import { cycle, eq, issue } from '@tracker/database'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { connect, startWork } from '../agent/connect-agent.ts'
import { startTeam } from '../change/start-team.ts'
import { startTestApp, type TestApp } from '../support.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp()
})
afterAll(() => app.stop())

async function startSorting() {
  const work = await startTeam(app)
  const { send, team, organizationId } = work
  const listTitles = async () =>
    (await send(`/teams/${team.id}/unsorted`)).body.map(({ title }: { title: string }) => title)
  const count = async () => (await send(`/workspaces/${organizationId}/unsorted`)).body
  const sort = (id: string, choice: unknown) => send(`/issues/${id}/sort`, choice)
  return { ...work, listTitles, count, sort }
}

it('sorts issues into a person, the cycle, the backlog or closed', async () => {
  const { team, send, createIssue, readIssue, addPerson, listTitles, count, sort } =
    await startSorting()
  const theo = await addPerson('Theo')
  await app.database
    .insert(cycle)
    .values({ teamId: team.id, number: 1, startsOn: '2026-01-05', endsOn: '2026-01-11' })
  const give = await createIssue({ title: 'Give', status: 'backlog' })
  const ready = await createIssue({ title: 'Ready', status: 'backlog' })
  const keep = await createIssue({ title: 'Keep', status: 'backlog' })
  const close = await createIssue({ title: 'Close' })
  await createIssue({ title: 'Held', holderId: theo.id })
  expect(await listTitles()).toEqual(['Close', 'Keep', 'Ready', 'Give'])
  expect(await count()).toEqual([{ teamId: team.id, count: 4 }])

  await sort(give.id, { answer: 'give', holderId: theo.id, isInCycle: true })
  await sort(ready.id, { answer: 'ready' })
  await sort(keep.id, { answer: 'backlog' })
  await sort(close.id, { answer: 'close' })
  expect(await listTitles()).toEqual([])
  expect(await count()).toEqual([])
  expect((await sort(keep.id, { answer: 'close' })).status).toBe(409)

  const given = (await readIssue(give.number)).issue
  expect(given).toMatchObject({ status: 'todo', holderId: theo.id })
  expect(given.cycleId).toBeTruthy()
  expect((await readIssue(ready.number)).issue.cycleId).toBe(given.cycleId)
  const kept = await readIssue(keep.number)
  expect(kept.events.at(-1)).toMatchObject({ kind: 'issue-sorted', detail: { answer: 'backlog' } })
  expect((await readIssue(close.number)).issue.status).toBe('done')
  expect((await send(`/issues/${close.id}/sort`, { answer: 'nope' })).status).toBe(400)
})

it('asks about backlog issues again after three months', async () => {
  const { createIssue, listTitles, sort } = await startSorting()
  const old = await createIssue({ title: 'Old', status: 'backlog' })
  await sort(old.id, { answer: 'backlog' })
  expect(await listTitles()).toEqual([])
  const sortedAt = new Date(Date.now() - 100 * 86_400_000)
  await app.database.update(issue).set({ sortedAt }).where(eq(issue.id, old.id))
  expect(await listTitles()).toEqual(['Old'])
})

it('undoes an answer, unless the issue has changed since', async () => {
  const { send, createIssue, readIssue, addPerson, listTitles, sort } = await startSorting()
  const theo = await addPerson('Theo')
  const { id, number } = await createIssue({ title: 'Oops', status: 'backlog' })
  const before = { status: 'backlog', sortedAt: null }

  const { savedAt } = (await sort(id, { answer: 'give', holderId: theo.id })).body
  expect((await send(`/issues/${id}/unsort`, { ...before, savedAt })).status).toBe(200)
  expect((await readIssue(number)).issue).toMatchObject({ ...before, holderId: null })
  expect(await listTitles()).toEqual(['Oops'])

  const second = (await sort(id, { answer: 'close' })).body
  await send(`/issues/${id}`, { title: 'Newer' }, 'PATCH')
  const refused = await send(`/issues/${id}/unsort`, { ...before, savedAt: second.savedAt })
  expect(refused.status).toBe(409)
})

it('keeps outsiders out', async () => {
  const mine = await startSorting()
  const theirs = await startSorting()
  const { id } = await theirs.createIssue({ title: 'Secret' })
  const answers = await Promise.all([
    mine.send(`/teams/${theirs.team.id}/unsorted`),
    mine.send(`/workspaces/${theirs.organizationId}/unsorted`),
    mine.sort(id, { answer: 'close' }),
    mine.send(`/issues/${id}/unsort`, {
      status: 'todo',
      sortedAt: null,
      savedAt: new Date().toISOString(),
    }),
  ])
  expect(answers.map(({ status }) => status)).toEqual([404, 404, 404, 404])
})

it('shows suggestions from a connected app without changing the issue', async () => {
  const { agent, issues, post, read } = await startWork(app)
  await post(issues, { title: 'Broken lock' })
  await post(issues, { title: 'Old idea' })
  const { call } = await connect(app, agent.key)
  expect((await call('list_unsorted')).text).toContain('Broken lock')

  const reason = 'It is broken for everyone.'
  const suggestions = [
    { issue: 'APP-1', answer: 'give', person: 'Sana', reason },
    { issue: 'APP-2', answer: 'close', reason: 'Nobody asked again.' },
  ]
  expect((await call('suggest_sorting', { suggestions })).text).toContain('Saved 2')
  expect((await call('list_unsorted')).text).toBe('Nothing needs a suggestion.')
  const nobody = [{ issue: 'APP-1', answer: 'give', reason }]
  expect((await call('suggest_sorting', { suggestions: nobody })).isError).toBe(true)

  const unsorted = await read(issues.replace('/issues', '/unsorted'))
  const broken = unsorted.find(({ number }: { number: number }) => number === 1)
  expect(broken).toMatchObject({
    holderId: null,
    status: 'todo',
    suggestion: { reason, choice: { answer: 'give', isInCycle: false } },
  })
})
