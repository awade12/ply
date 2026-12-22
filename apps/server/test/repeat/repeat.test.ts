import { findNextRepeat, findToday, moveDays } from '@tracker/contract'
import { eq, issueRepeat, sql } from '@tracker/database'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { makeDueIssues, makeNextIssue } from '../../src/issue/repeat/make-next-issue.ts'
import { watchMoves } from '../../src/notification/move/watch-moves.ts'
import { startTeam } from '../change/start-team.ts'
import { startTestApp, type TestApp } from '../support.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp({ canEmail: true })
})
afterAll(() => app.stop())

const today = findToday('UTC')
const weekly = { every: 'week', nextOn: moveDays(today, 7), timeZone: 'UTC' }

const makeDue = (issueId: string, nextOn: string) =>
  app.database
    .update(issueRepeat)
    .set({ startsOn: nextOn, nextOn, appearsAt: sql`now() - interval '1 minute'` })
    .where(eq(issueRepeat.issueId, issueId))

async function startRepeat(change: Record<string, unknown> = {}) {
  const work = await startTeam(app)
  const issue = await work.createIssue({ title: 'Send invoices' })
  const setRepeat = (repeat: unknown, as?: string) =>
    work.send(`/issues/${issue.id}`, { repeat }, 'PATCH', as)
  expect((await setRepeat({ ...weekly, ...change })).status).toBe(200)
  const readAll = async () => (await work.send(`/teams/${work.team.id}/issues`)).body
  const readNewest = async () =>
    (await readAll()).toSorted((a: Numbered, b: Numbered) => b.number - a.number)[0]
  return { ...work, issue, setRepeat, readAll, readNewest }
}

type Numbered = { number: number }

it('finds the next day for every rhythm', () => {
  expect(findNextRepeat('weekday', '2026-12-21', '2026-12-25')).toBe('2026-12-28')
  expect(findNextRepeat('week', '2026-12-04', '2026-12-25')).toBe('2027-01-01')
  expect(findNextRepeat('two-weeks', '2026-12-04', '2026-12-05')).toBe('2026-12-18')
  expect(findNextRepeat('month', '2026-01-31', '2026-01-31')).toBe('2026-02-28')
  expect(findNextRepeat('month', '2026-01-31', '2026-02-28')).toBe('2026-03-31')
  expect(findNextRepeat('quarter', '2026-11-30', '2026-12-22')).toBe('2027-02-28')
  expect(findNextRepeat('year', '2024-02-29', '2027-02-28')).toBe('2028-02-29')
})

it('saves, changes and stops', async () => {
  const { issue, setRepeat, readIssue } = await startRepeat()
  const saved = await readIssue(issue.number)
  expect(saved.issue.repeat).toEqual({ ...weekly, daysEarly: 0, holderId: null })
  expect(saved.events.at(-1).detail.fields).toEqual(['repeat'])

  expect((await setRepeat({ ...weekly, nextOn: today })).status).toBe(422)
  expect((await setRepeat({ ...weekly, daysEarly: 7 })).status).toBe(400)
  expect((await setRepeat({ ...weekly, timeZone: 'Moon/Base' })).status).toBe(400)
  expect((await setRepeat({ ...weekly, holderId: 'nobody' })).status).toBe(422)

  await setRepeat(null)
  expect((await readIssue(issue.number)).issue.repeat).toBeNull()
})

it('makes a fresh copy with its parts and moves the schedule to it', async () => {
  const { issue, team, send, createIssue, readIssue, readAll, readNewest, addPerson, setRepeat } =
    await startRepeat()
  const theo = await addPerson('Theo')
  await setRepeat({ ...weekly, holderId: theo.id })
  await createIssue({ title: 'Check hours', parentId: issue.id, holderId: theo.id })
  const description = '- [x] Export\n- [ ] Send'
  await send(`/issues/${issue.id}`, { description, status: 'done', priority: 'high' }, 'PATCH')
  await makeDue(issue.id, today)
  await Promise.all([
    makeNextIssue(app.database, issue.id),
    makeNextIssue(app.database, issue.id),
    makeDueIssues(app.database),
  ])

  expect(await readAll()).toHaveLength(4)
  const part = await readNewest()
  expect(part).toMatchObject({ title: 'Check hours', status: 'todo', holderId: theo.id })
  const { issue: made } = await readIssue(part.number - 1)
  expect(made).toMatchObject({
    title: 'Send invoices',
    description: '- [ ] Export\n- [ ] Send',
    status: 'todo',
    priority: 'high',
    dueOn: today,
    teamId: team.id,
    holderId: theo.id,
    repeat: { every: 'week', nextOn: moveDays(today, 7), holderId: theo.id },
  })
  expect(part.parentId).toBe(made.id)
  expect((await readIssue(issue.number)).issue.repeat).toBeNull()
})

it('makes one copy for all the days that were missed, and none while deleted', async () => {
  const { issue, send, readAll, readNewest } = await startRepeat()
  await makeDue(issue.id, moveDays(today, -22))
  await send(`/issues/${issue.id}`, undefined, 'DELETE')
  await makeNextIssue(app.database, issue.id)
  expect(await readAll()).toHaveLength(0)

  await send(`/issues/${issue.id}/restore`, {})
  await makeNextIssue(app.database, issue.id)
  expect(await readAll()).toHaveLength(2)
  expect(await readNewest()).toMatchObject({
    dueOn: moveDays(today, -1),
    repeat: { nextOn: moveDays(today, 6) },
  })
})

it('tells people about their own, and carries on after someone leaves', async () => {
  const work = await startRepeat()
  const { issue, addPerson, setRepeat, send, organizationId, readNewest } = work
  const theo = await addPerson('Theo')
  await setRepeat({ ...weekly, holderId: theo.id }, theo.cookie)
  await makeDue(issue.id, today)
  const stopWatching = watchMoves(app.services, 100)
  await makeNextIssue(app.database, issue.id)
  await vi.waitFor(() => expect(app.emails.get(theo.email)).toContain('is back'), 3000)
  await stopWatching()

  const removed = await send(
    `/workspaces/${organizationId}/members/${theo.id}`,
    undefined,
    'DELETE',
  )
  expect(removed.status).toBe(200)
  const second = await readNewest()
  await makeDue(second.id, today)
  await makeNextIssue(app.database, second.id)
  expect(await readNewest()).toMatchObject({ number: second.number + 1, holderId: null })
})
