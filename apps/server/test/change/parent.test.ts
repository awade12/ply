import { afterAll, beforeAll, expect, it } from 'vitest'
import { startTestApp, type TestApp } from '../support.ts'
import { startTeam } from './start-team.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp()
})
afterAll(() => app.stop())

it('moves an issue under another and out again', async () => {
  const { send, createIssue, readIssue } = await startTeam(app)
  const parent = await createIssue({ title: 'Checkout' })
  const child = await createIssue({ title: 'Apple Pay' })
  const move = (parentId: string | null) => send(`/issues/${child.id}`, { parentId }, 'PATCH')

  expect((await move(parent.id)).status).toBe(200)
  const { issue, subIssues } = await readIssue(parent.number)
  expect(issue.subIssueCounts.issueCount).toBe(1)
  expect(subIssues).toMatchObject([{ id: child.id }])
  expect((await readIssue(child.number)).events.at(-1)).toMatchObject({
    kind: 'issue-edited',
    detail: { fields: ['parent issue'] },
  })

  await move(null)
  expect((await readIssue(child.number)).parent).toBeNull()
})

it('keeps sub-issues one level deep', async () => {
  const { send, createIssue } = await startTeam(app)
  const other = await startTeam(app)
  const parent = await createIssue({ title: 'Checkout' })
  const child = await createIssue({ title: 'Apple Pay', parentId: parent.id })
  const loose = await createIssue({ title: 'Receipts' })
  const outside = await other.createIssue({ title: 'Elsewhere' })
  const attempt = async (issueId: string, parentId: string) =>
    (await send(`/issues/${issueId}`, { parentId }, 'PATCH')).status

  expect(await attempt(parent.id, loose.id)).toBe(422)
  expect(await attempt(loose.id, child.id)).toBe(422)
  expect(await attempt(loose.id, loose.id)).toBe(422)
  expect(await attempt(loose.id, outside.id)).toBe(422)
})

it('restores a sub-issue on its own when its parent has moved under another', async () => {
  const { send, createIssue, readIssue } = await startTeam(app)
  const top = await createIssue({ title: 'Launch' })
  const parent = await createIssue({ title: 'Checkout' })
  const child = await createIssue({ title: 'Apple Pay', parentId: parent.id })

  await send(`/issues/${child.id}`, undefined, 'DELETE')
  expect((await send(`/issues/${parent.id}`, { parentId: top.id }, 'PATCH')).status).toBe(200)
  await send(`/issues/${child.id}/restore`, {})
  expect((await readIssue(child.number)).parent).toBeNull()
})
