import { afterAll, beforeAll, expect, it } from 'vitest'
import { startTestApp, type TestApp } from '../support.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp()
})
afterAll(() => app.stop())

it('keeps the history and drops finished work from your moves', async () => {
  const { cookie } = await app.signIn('Sana')
  const { organizationId, team } = await app.createWorkspace(cookie)
  const read = async (path: string) => (await app.send(path, undefined, cookie)).json()
  const [workspace] = await read('/api/workspaces')
  const holderId = workspace.people[0].id
  const created = await app.send(`/api/teams/${team.id}/issues`, { title: 'Refund' }, cookie)
  const { id, number } = await created.json()

  await app.send(`/api/issues/${id}/pass`, { holderId, nextStep: 'Check it' }, cookie)
  const { yours, waiting } = await read(`/api/moves/${organizationId}`)
  expect(yours).toMatchObject([{ teamCode: 'APP', issue: { id, passerId: holderId } }])
  expect(waiting).toEqual([])

  await app.send(`/api/issues/${id}/comments`, { text: 'Looks right' }, cookie)
  await app.send(`/api/issues/${id}`, { status: 'done', title: 'Refund fast' }, cookie, 'PATCH')
  expect((await read(`/api/moves/${organizationId}`)).yours).toEqual([])

  const { issue, events } = await read(`/api/teams/${team.id}/issues/${number}`)
  expect(issue).toMatchObject({ title: 'Refund fast', status: 'done' })
  expect(events.map(({ kind }: { kind: string }) => kind)).toEqual([
    'issue-created',
    'issue-passed',
    'commented',
    'status-changed',
    'issue-edited',
  ])
})
