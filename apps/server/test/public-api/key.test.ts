import { eq, member } from '@tracker/database'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { startTestApp, type TestApp } from '../support.ts'
import { startKey } from './start-key.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp()
})
afterAll(() => app.stop())

const attempt = async (calls: Promise<{ status: number }>[]) =>
  (await Promise.all(calls)).map(({ status }) => status)

describe('API keys', () => {
  it('works as its owner, and history says which key it was', async () => {
    const { team, call, readIssue } = await startKey(app)
    const created = await call('/issues', { teamId: team.id, title: 'From a script' })
    expect(created.status).toBe(201)
    const { issue, events } = await readIssue(1)
    expect(issue.title).toBe('From a script')
    expect(events[0].through).toBe('Night script')
  })

  it('shows the key once, then only its name and last use', async () => {
    const { send, keys, key, call } = await startKey(app)
    expect(key).toMatch(/^ply_/)
    const before = (await send(keys)).body
    expect(before).toMatchObject([{ name: 'Night script', lastUsedAt: null }])
    expect(JSON.stringify(before)).not.toContain(key)
    await call('/workspace')
    expect((await send(keys)).body[0].lastUsedAt).not.toBeNull()
    expect((await send(keys, { name: ' ' })).status).toBe(400)
  })

  it('stays inside the workspace it was made in', async () => {
    const { cookie, call, organizationId, send } = await startKey(app)
    const other = await app.createWorkspace(cookie)
    const { body: issue } = await send(`/teams/${other.team.id}/issues`, { title: 'Private' })
    const { body: project } = await send(`/workspaces/${other.organizationId}/projects`, {
      name: 'Private',
    })
    const { body: doc } = await send(`/projects/${project.id}/documents`, { title: 'Private' })
    const { body: label } = await send(`/workspaces/${other.organizationId}/labels`, {
      name: 'Private',
      color: 'pink',
    })
    await send(`/issues/${issue.id}/comments`, { text: 'Private' })
    const { body: loaded } = await send(`/teams/${other.team.id}/issues/1`)
    const comment = loaded.events.at(-1).id
    const { body: cycle } = await send(`/teams/${other.team.id}/cycles`, {
      startsOn: '2026-12-21',
      weeks: 1,
    })

    expect((await call('/workspace')).body.id).toBe(organizationId)
    const refused = await attempt([
      call(`/issues/${issue.id}`),
      call(`/issues/${issue.id}`, { title: 'No' }, 'PATCH'),
      call(`/issues/${issue.id}`, undefined, 'DELETE'),
      call(`/issues/${issue.id}/pass`, { holderId: null }),
      call(`/issues/${issue.id}/comments`),
      call(`/issues/${issue.id}/comments`, { text: 'No' }),
      call(`/comments/${comment}`, { text: 'No' }, 'PATCH'),
      call(`/comments/${comment}`, undefined, 'DELETE'),
      call('/issues', { teamId: other.team.id, title: 'No' }),
      call(`/projects/${project.id}`),
      call(`/projects/${project.id}`, { name: 'No' }, 'PATCH'),
      call(`/projects/${project.id}`, undefined, 'DELETE'),
      call(`/projects/${project.id}/docs`),
      call(`/projects/${project.id}/docs`, { title: 'No' }),
      call(`/docs/${doc.id}`),
      call(`/docs/${doc.id}`, { isPinned: true }, 'PATCH'),
      call(`/docs/${doc.id}`, undefined, 'DELETE'),
      call(`/labels/${label.id}`, { name: 'No' }, 'PATCH'),
      call(`/labels/${label.id}`, undefined, 'DELETE'),
      call('/cycles', { teamId: other.team.id, startsOn: '2026-12-21', weeks: 1 }),
      call(`/cycles/${cycle.id}/finish`, { today: '2026-12-22', leftovers: 'no-cycle' }),
    ])
    expect(refused).toEqual(refused.map(() => 404))

    await send(`/issues/${issue.id}`, undefined, 'DELETE')
    await send(`/projects/${project.id}`, undefined, 'DELETE')
    const restored = await attempt([
      call(`/issues/${issue.id}/restore`, undefined, 'POST'),
      call(`/projects/${project.id}/restore`, undefined, 'POST'),
    ])
    expect(restored).toEqual([404, 404])

    const lists = await Promise.all([
      call(`/issues?teamId=${other.team.id}`),
      call('/projects'),
      call('/labels'),
      call('/cycles'),
      call('/search?words=Private'),
    ])
    expect(JSON.stringify(lists)).not.toContain('Private')
  })

  it('only works on the public API', async () => {
    const start = await startKey(app)
    const { key, keys, organizationId } = start
    const callApp = async (path: string, body?: unknown) =>
      app.request(`http://localhost:5173/api${path}`, {
        method: body ? 'POST' : 'GET',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
        body: body ? JSON.stringify(body) : undefined,
      })
    const refused = await attempt([
      callApp('/workspaces'),
      callApp(keys),
      callApp(keys, { name: 'Another' }),
      callApp(`/workspaces/${organizationId}/agents`, { name: 'Another' }),
      callApp(`/workspaces/${organizationId}/connections`),
      callApp(`/live/${organizationId}`),
      callApp('/notifications'),
      callApp('/mcp', {}),
    ])
    expect(refused).toEqual(refused.map(() => 401))
  })

  it('belongs to one person', async () => {
    const { addPerson, send, keys } = await startKey(app)
    const theo = await addPerson('Theo')
    expect((await send(keys, undefined, undefined, theo.cookie)).body).toEqual([])
    const [{ id }] = (await send(keys)).body
    expect((await send(`/keys/${id}`, undefined, 'DELETE', theo.cookie)).status).toBe(404)
    const { cookie: stranger } = await app.signIn('Outsider')
    expect((await send(keys, undefined, undefined, stranger)).status).toBe(404)
    expect((await send(keys, { name: 'Mine' }, undefined, stranger)).status).toBe(404)
  })

  it('stops at once when removed, or when its owner leaves', async () => {
    const first = await startKey(app)
    const [{ id }] = (await first.send(first.keys)).body
    expect((await first.send(`/keys/${id}`, undefined, 'DELETE')).status).toBe(200)
    expect((await first.call('/workspace')).status).toBe(401)

    const second = await startKey(app)
    await app.database.delete(member).where(eq(member.organizationId, second.organizationId))
    expect((await second.call('/workspace')).status).toBe(401)
  })
})
