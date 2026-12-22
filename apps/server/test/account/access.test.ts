import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { startTestApp, type TestApp } from '../support.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp()
})
afterAll(() => app.stop())

describe('access', () => {
  it('asks signed-out people to sign in', async () => {
    expect((await app.send('/api/workspaces')).status).toBe(401)
  })

  it('hides a workspace from everyone outside it', async () => {
    const owner = await app.signIn('Sana')
    const outsider = await app.signIn('Omar')
    const { organizationId, team } = await app.createWorkspace(owner.cookie)
    const path = `/api/teams/${team.id}/issues`
    const issue = await (await app.send(path, { title: 'Secret' }, owner.cookie)).json()

    const attempts = await Promise.all([
      app.send(path, undefined, outsider.cookie),
      app.send(path, { title: 'Sneaky' }, outsider.cookie),
      app.send(`${path}/${issue.number}`, undefined, outsider.cookie),
      app.send(`/api/moves/${organizationId}`, undefined, outsider.cookie),
      app.send(`/api/issues/${issue.id}`, { status: 'done' }, outsider.cookie, 'PATCH'),
      app.send(`/api/issues/${issue.id}/comments`, { text: 'Hi' }, outsider.cookie),
      app.send(`/api/issues/${issue.id}/pass`, { holderId: null }, outsider.cookie),
      app.send(`/api/live/${organizationId}`, undefined, outsider.cookie),
      app.send('/api/teams', { organizationId, name: 'Mine', code: 'MINE' }, outsider.cookie),
    ])
    expect(attempts.map(({ status }) => status)).toEqual(attempts.map(() => 404))
  })
})
