import { member } from '@tracker/database'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { startTestApp, type TestApp } from '../support.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp()
})
afterAll(() => app.stop())

async function startSettings() {
  const owner = await app.signIn('Sana')
  const { organizationId, team } = await app.createWorkspace(owner.cookie)
  const read = async (cookie: string) => {
    const workspaces = await (await app.send('/api/workspaces', undefined, cookie)).json()
    return workspaces.find(({ id }: { id: string }) => id === organizationId)
  }
  return { owner, team, organizationId, read, workspacePath: `/api/workspaces/${organizationId}` }
}

describe('settings', () => {
  it('lets the owner rename the workspace, but not a regular member', async () => {
    const { owner, organizationId, workspacePath, read } = await startSettings()
    const theo = await app.signIn('Theo')
    const session = await app.send('/api/auth/get-session', undefined, theo.cookie)
    const { user } = await session.json()
    await app.database.insert(member).values({
      id: user.id,
      organizationId,
      userId: user.id,
      role: 'member',
      createdAt: new Date(),
    })
    const rename = (name: string, cookie: string) =>
      app.send(workspacePath, { name }, cookie, 'PATCH')
    expect((await rename('Harbour Bikes', owner.cookie)).status).toBe(200)
    expect((await rename('Mine now', theo.cookie)).status).toBe(403)
    expect((await rename(' ', owner.cookie)).status).toBe(400)
    expect(await read(theo.cookie)).toMatchObject({ name: 'Harbour Bikes', role: 'member' })

    const members = await app.send(`${workspacePath}/members`, undefined, theo.cookie)
    expect(await members.json()).toMatchObject([
      { email: owner.email, role: 'owner' },
      { email: theo.email, role: 'member' },
    ])
  })

  it('turns cycles and Sort off, but not while a cycle is running', async () => {
    const { owner, team, organizationId, workspacePath, read } = await startSettings()
    const send = (path: string, body?: unknown, method?: string) =>
      app.send(`/api${path}`, body, owner.cookie, method)
    const change = (body: unknown) => send(`/teams/${team.id}`, body, 'PATCH')
    const start = () => send(`/teams/${team.id}/cycles`, { startsOn: '2026-01-05', weeks: 1 })
    await send(`/teams/${team.id}/issues`, { title: 'Nobody has this' })
    const countUnsorted = async () =>
      (await app.send(`${workspacePath}/unsorted`, undefined, owner.cookie)).json()
    expect(await countUnsorted()).toEqual([{ teamId: team.id, count: 1 }])
    expect((await change({ hasSort: false })).status).toBe(200)
    expect(await countUnsorted()).toEqual([])

    const cycle = await (await start()).json()
    expect((await change({ hasCycles: false })).status).toBe(409)
    await send(`/cycles/${cycle.id}/finish`, { today: '2026-01-11', leftovers: 'no-cycle' })
    expect((await change({ hasCycles: false })).status).toBe(200)
    expect((await start()).status).toBe(409)
    const { teams } = await read(owner.cookie)
    expect(teams).toMatchObject([{ organizationId, hasCycles: false, hasSort: false }])
  })

  it('changes a team, and hides all of it from outsiders', async () => {
    const { owner, team, workspacePath, read } = await startSettings()
    const teamPath = `/api/teams/${team.id}`
    const change = { name: 'Mobile', stuckAfterDays: null }
    expect((await app.send(teamPath, change, owner.cookie, 'PATCH')).status).toBe(200)
    expect((await read(owner.cookie)).teams).toMatchObject([change])

    const { cookie } = await app.signIn('Omar')
    const attempts = await Promise.all([
      app.send(teamPath, change, cookie, 'PATCH'),
      app.send(workspacePath, { name: 'Mine' }, cookie, 'PATCH'),
      app.send(`${workspacePath}/members`, undefined, cookie),
    ])
    expect(attempts.map(({ status }) => status)).toEqual([404, 404, 404])
  })
})
