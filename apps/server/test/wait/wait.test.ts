import { afterAll, beforeAll, expect, it } from 'vitest'
import { startTeam } from '../change/start-team.ts'
import { startTestApp, type TestApp } from '../support.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp()
})
afterAll(() => app.stop())

async function startWaiting() {
  const work = await startTeam(app)
  const { user } = (await work.send('/auth/get-session')).body
  const first = await work.createIssue({ title: 'Deposit' })
  const second = await work.createIssue({ title: 'Receipts' })
  const waitsOnIds = [first.id, second.id]
  const waiter = await work.createIssue({ title: 'Launch', holderId: user.id, waitsOnIds })
  const change = (issueId: string, input: object) => work.send(`/issues/${issueId}`, input, 'PATCH')
  const readMoves = async () => (await work.send(`/moves/${work.organizationId}`)).body
  const readFreed = async () =>
    (await work.readIssue(waiter.number)).events
      .filter(({ kind }: { kind: string }) => kind === 'issue-freed')
      .map(({ detail }: { detail: unknown }) => detail)
  return { ...work, first, second, waiter, change, readMoves, readFreed }
}

it('is not your move until everything it waits on is done', async () => {
  const { first, second, waiter, change, readMoves, readFreed, readIssue, send, organizationId } =
    await startWaiting()
  expect(await readMoves()).toMatchObject({ yours: [], notYet: [{ issue: { id: waiter.id } }] })
  expect((await send(`/moves/${organizationId}/counts`)).body).toEqual([])
  expect((await readIssue(first.number)).waiters).toMatchObject([{ id: waiter.id }])

  await change(first.id, { status: 'done' })
  expect((await readMoves()).yours).toEqual([])
  await change(second.id, { status: 'done' })
  expect(await readMoves()).toMatchObject({ yours: [{ issue: { id: waiter.id } }], notYet: [] })
  expect(await readFreed()).toEqual([{ how: 'finished', title: 'Receipts' }])

  await change(second.id, { status: 'todo' })
  expect((await readMoves()).yours).toEqual([])
})

it('hears about it once when both finish at the same moment', async () => {
  const { first, second, change, readFreed } = await startWaiting()
  const results = await Promise.all([first, second].map(({ id }) => change(id, { status: 'done' })))
  expect(results.map(({ status }) => status)).toEqual([200, 200])
  expect(await readFreed()).toHaveLength(1)
})

it('can start when the wait is deleted or taken away', async () => {
  const { first, second, waiter, change, readFreed, readIssue, send } = await startWaiting()
  await change(waiter.id, { waitsOnIds: [first.id] })
  expect((await readIssue(waiter.number)).events.at(-1).detail).toEqual({
    fields: ['issues it waits on'],
  })
  await send(`/issues/${first.id}`, undefined, 'DELETE')
  await change(waiter.id, { waitsOnIds: [second.id] })
  await change(waiter.id, { waitsOnIds: [] })
  expect(await readFreed()).toEqual([{ how: 'deleted', title: 'Deposit' }, { how: 'cleared' }])

  await send(`/issues/${first.id}/restore`, {})
  expect((await readIssue(waiter.number)).issue.waitsOn).toMatchObject([{ id: first.id }])
})

it('refuses circles and issues from elsewhere', async () => {
  const { first, second, waiter, change, createIssue } = await startWaiting()
  const outside = await (await startTeam(app)).createIssue({ title: 'Elsewhere' })
  const last = await createIssue({ title: 'Party', waitsOnIds: [waiter.id] })
  const attempt = async (issueId: string, waitsOnId: string) =>
    (await change(issueId, { waitsOnIds: [waitsOnId] })).status

  expect(await attempt(first.id, first.id)).toBe(422)
  expect(await attempt(first.id, last.id)).toBe(422)
  expect(await attempt(first.id, outside.id)).toBe(422)
  const both = await Promise.all([attempt(first.id, second.id), attempt(second.id, first.id)])
  expect(both.sort()).toEqual([200, 422])
})
