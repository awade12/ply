import { jwks } from '@tracker/database'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { forgetUnreadableKeys } from '../../src/connection/setup/forget-unreadable-keys.ts'
import { startTestApp, type TestApp, testSecret } from '../support.ts'
import { connect, startWork } from './connect-agent.ts'
import { askToConnect, connectApp, requestTokens } from './connect-app.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp()
})
afterAll(() => app.stop())

describe('connected apps', () => {
  it('tells apps where to sign in', async () => {
    const refused = await app.send('/api/mcp', {})
    expect(refused.status).toBe(401)
    const details = refused.headers.get('www-authenticate')?.match(/resource_metadata="([^"]+)"/)
    const found = await (await app.request(details?.[1] ?? '')).json()
    expect(found.resource).toBe('http://localhost:5173/api/mcp')
    const [issuer] = found.authorization_servers
    const { pathname, origin } = new URL(issuer)
    const server = await app.request(`${origin}/.well-known/oauth-authorization-server${pathname}`)
    expect(await server.json()).toMatchObject({
      client_id_metadata_document_supported: true,
      registration_endpoint: expect.stringContaining('/oauth2/register'),
    })
  })

  it('asks first, then works as the person who allowed it', async () => {
    const { cookie, issues, organizationId, post, read, userId } = await startWork(app)
    await post(issues, { title: 'Mine', holderId: userId })
    const { page, request } = await askToConnect(app, cookie)
    expect(page.pathname).toBe('/connect')
    expect(await read(`/connect/${request}`)).toEqual({
      name: 'Claude Code',
      returnsTo: 'this computer',
    })

    const { token } = await connectApp(app, cookie, organizationId)
    const { client, call } = await connect(app, token)
    expect(client.getInstructions()).toContain('You are working as')
    expect((await call('list_my_moves')).text).toContain('Mine')
    expect((await call('update_issue', { issue: 'APP-1', status: 'done' })).isError).toBe(false)
    const { issue, events } = await read(`${issues}/1`)
    expect(issue.status).toBe('done')
    expect(events[0]).toMatchObject({ actorId: userId, through: null })
    expect(events.at(-1)).toMatchObject({ actorId: userId, through: 'Claude Code' })
  })

  it('reaches only the workspace it was allowed into', async () => {
    const mine = await startWork(app)
    const other = await app.createWorkspace(mine.cookie)
    const project = await mine.post(`/workspaces/${other.organizationId}/projects`, { name: 'B' })
    const { id } = await mine.post(`/projects/${project.id}/documents`, { kind: 'note' })
    const { token } = await connectApp(app, mine.cookie, mine.organizationId)
    const { call } = await connect(app, token)
    const attempts = await Promise.all([
      call('read_doc', { doc: id }),
      call('update_doc', { doc: id, version: 1, text: 'Hi' }),
      call('arrange_doc', { doc: id, isPinned: true }),
      call('delete_doc', { doc: id }),
      call('read_project', { project: 'B' }),
    ])
    expect(attempts.map(({ isError }) => isError)).toEqual([true, true, true, true, true])

    const theirs = await startWork(app)
    const { request } = await askToConnect(app, mine.cookie)
    const input = { request, organizationId: theirs.organizationId, isAllowed: true }
    expect((await app.send('/api/connect', input, mine.cookie)).status).toBe(404)
  })

  it('asks every time, and respects no', async () => {
    const { cookie, organizationId } = await startWork(app)
    await connectApp(app, cookie, organizationId)
    const { page, request } = await askToConnect(app, cookie)
    expect(page.pathname).toBe('/connect')
    const input = { request, organizationId, isAllowed: false }
    const { url } = await (await app.send('/api/connect', input, cookie)).json()
    expect(new URL(url).searchParams.get('error')).toBe('access_denied')
    expect(new URL(url).searchParams.has('code')).toBe(false)

    const changed = Buffer.from(request, 'base64url').toString().replace('43210', '43211')
    const forged = { ...input, request: Buffer.from(changed).toString('base64url') }
    expect((await app.send('/api/connect', forged, cookie)).status).toBe(410)
    expect((await app.send('/api/connect', input)).status).toBe(401)
  })

  it('stops at once when disconnected', async () => {
    const { cookie, organizationId, read } = await startWork(app)
    const { clientId, token, refreshToken } = await connectApp(app, cookie, organizationId)
    const { call } = await connect(app, token)
    const [listed] = await read(`/workspaces/${organizationId}/connections`)
    expect(listed.name).toBe('Claude Code')

    const { cookie: stranger } = await app.signIn('Outsider')
    const path = `/api/connections/${listed.id}`
    expect((await app.send(path, undefined, stranger, 'DELETE')).status).toBe(404)
    expect((await app.send(path, undefined, cookie, 'DELETE')).status).toBe(200)
    await expect(call('list_my_moves')).rejects.toThrow()
    const refresh = { grant_type: 'refresh_token', client_id: clientId }
    const { status } = await requestTokens(app, { ...refresh, refresh_token: refreshToken })
    expect(status).toBeGreaterThanOrEqual(400)
    expect(await read(`/workspaces/${organizationId}/connections`)).toEqual([])
  })

  it('forgets only the signing keys it can no longer open', async () => {
    const lost = { id: crypto.randomUUID(), publicKey: '{}', privateKey: '"00"' }
    const list = async () => (await app.database.select().from(jwks)).map(({ id }) => id)
    const before = await list()
    await app.database.insert(jwks).values({ ...lost, createdAt: new Date(0) })
    await forgetUnreadableKeys(app.database, testSecret)
    expect(before).not.toHaveLength(0)
    expect(await list()).toEqual(before)
  })
})
