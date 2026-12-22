import { findToday, moveDays } from '@tracker/contract'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { connect, startWork } from '../agent/connect-agent.ts'
import { startKey } from '../public-api/start-key.ts'
import { startTestApp, type TestApp } from '../support.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp()
})
afterAll(() => app.stop())

const nextOn = moveDays(findToday('America/Chicago'), 20)

it('lets connected apps set and stop a repeat by name', async () => {
  const { agent } = await startWork(app)
  const { call } = await connect(app, agent.key)
  await call('create_issue', { title: 'Check backups' })
  const change = (repeat: unknown) => call('update_issue', { issue: 'APP-1', repeat })
  const read = async () => JSON.parse((await call('read_issue', { issue: 'APP-1' })).text).repeats

  const repeat = { every: 'month', nextOn, daysEarly: 3, timeZone: 'America/Chicago' }
  expect((await change({ ...repeat, giveTo: 'Sana' })).isError).toBe(false)
  expect(await read()).toEqual({ every: 'month', nextOn, daysEarly: 3, goesTo: 'Sana' })
  expect((await change({ ...repeat, giveTo: 'Nobody' })).isError).toBe(true)
  expect((await change({ ...repeat, every: 'weekday' })).isError).toBe(true)
  expect((await change(null)).isError).toBe(false)
  expect(await read()).toBeNull()
})

it('lets scripts set and stop a repeat', async () => {
  const { team, call } = await startKey(app)
  const created = await call('/issues', { teamId: team.id, title: 'Renew the domain' })
  expect(created.body.repeat).toBeNull()
  const change = (repeat: unknown) => call(`/issues/${created.body.key}`, { repeat }, 'PATCH')
  const saved = await change({ every: 'year', nextOn, daysEarly: 14 })
  const expected = { every: 'year', nextOn, daysEarly: 14, holderId: null, timeZone: 'UTC' }
  expect(saved.body.repeat).toEqual(expected)
  expect((await change({ every: 'weekday', nextOn, daysEarly: 14 })).status).toBe(400)
  expect((await change(null)).body.repeat).toBeNull()
})
