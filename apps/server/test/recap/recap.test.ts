import { eq, issue } from '@tracker/database'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { connect, startWork } from '../agent/connect-agent.ts'
import { startTeam } from '../change/start-team.ts'
import { startTestApp, type TestApp } from '../support.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp()
})
afterAll(() => app.stop())

const finish = (id: string, createdAt: string, finishedAt: string) =>
  app.database
    .update(issue)
    .set({ createdAt: new Date(createdAt), finishedAt: new Date(finishedAt) })
    .where(eq(issue.id, id))

const path = (teamId: string, week: string, { until = week, timeZone = 'UTC' } = {}) =>
  `/teams/${teamId}/recap?${new URLSearchParams({ week, until, timeZone })}`

it('counts finished work by week, in the time zone of the reader', async () => {
  const { team, send, createIssue } = await startTeam(app)
  const add = (title: string) => createIssue({ title, status: 'done' })
  const [early, slow, sunday, deleted] = [
    await add('Early'),
    await add('Slow'),
    await add('Sunday night'),
    await add('Deleted'),
  ]
  await finish(early.id, '2026-01-01T12:00:00Z', '2026-01-02T12:00:00Z')
  await finish(slow.id, '2026-01-01T12:00:00Z', '2026-01-07T12:00:00Z')
  await finish(sunday.id, '2026-01-10T03:00:00Z', '2026-01-12T03:00:00Z')
  await finish(deleted.id, '2026-01-06T12:00:00Z', '2026-01-07T12:00:00Z')
  await send(`/issues/${deleted.id}`, undefined, 'DELETE')

  const { body } = await send(path(team.id, '2026-01-05'))
  expect(body.weeks).toHaveLength(11)
  expect(body.weeks.slice(-2)).toEqual([
    { week: '2025-12-29', doneCount: 1, daysToFinish: 1 },
    { week: '2026-01-05', doneCount: 1, daysToFinish: 6 },
  ])
  expect(body).toMatchObject({ done: [{ title: 'Slow' }], hasEarlier: true, summary: null })

  const inNewYork = await send(path(team.id, '2026-01-05', { timeZone: 'America/New_York' }))
  expect(inNewYork.body.done.map(({ title }: { title: string }) => title)).toEqual([
    'Sunday night',
    'Slow',
  ])
  expect(inNewYork.body.weeks.at(-1)).toMatchObject({ doneCount: 2, daysToFinish: 4 })
  expect((await send(path(team.id, '2025-12-29'))).body.hasEarlier).toBe(false)
})

it('shows who has the move and what has waited the longest', async () => {
  const { team, send, createIssue, addPerson } = await startTeam(app)
  const theo = await addPerson('Theo')
  const old = await createIssue({ title: 'Old', holderId: theo.id })
  await createIssue({ title: 'New', holderId: theo.id })
  await createIssue({ title: 'Free' })
  const heldSince = new Date(Date.now() - 3 * 86_400_000)
  await app.database.update(issue).set({ heldSince }).where(eq(issue.id, old.id))

  const { body } = await send(path(team.id, '2026-01-05'))
  expect(body.moves).toEqual([{ holderId: theo.id, count: 2 }])
  expect(body.waits).toMatchObject([{ title: 'Old', heldSince: heldSince.toISOString() }])
  expect(body.openWithNobody).toBe(1)
})

it('refuses odd weeks and hides everything from outsiders', async () => {
  const { team, send } = await startTeam(app)
  const theirs = await startTeam(app)
  const answers = await Promise.all([
    send(path(team.id, '2026-01-06')),
    send(path(team.id, '2026-01-05', { timeZone: 'Nowhere/Land' })),
    send(path(team.id, '2026-01-05', { until: '2026-05-04' })),
    send(path(team.id, '2026-01-05', { until: '2025-12-29' })),
    send(path(theirs.team.id, '2026-01-05')),
  ])
  expect(answers.map(({ status }) => status)).toEqual([400, 400, 400, 400, 404])
})

it('lets a connected app read the recap and write its summary', async () => {
  const { agent, cookie, issues, post, read } = await startWork(app)
  const teamId = issues.split('/')[2] ?? ''
  const made = await post(issues, { title: 'Split a ride', status: 'done' })
  await finish(made.id, '2026-01-05T12:00:00Z', '2026-01-06T12:00:00Z')
  const { call } = await connect(app, agent.key)
  expect((await call('read_recap', { week: '2026-01-08' })).text).toContain('Split a ride')

  await call('write_recap', { week: '2026-01-08', summary: 'First try.' })
  const saved = await call('write_recap', { week: '2026-01-05', summary: 'Rides can be split.' })
  expect(saved.text).toContain('/APP/recap?week=2026-01-05')
  const recap = await read(path(teamId, '2026-01-05'))
  expect(recap.summary).toMatchObject({ text: 'Rides can be split.', actorId: agent.id })
  expect((await call('write_recap', { week: '2999-01-01', summary: 'Soon' })).isError).toBe(true)

  await app.send(`/api/teams/${teamId}`, { hasRecap: false }, cookie, 'PATCH')
  expect((await call('read_recap')).text).toContain('Recap is turned off')
})
