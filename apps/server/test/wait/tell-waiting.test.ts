import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { watchMoves } from '../../src/notification/move/watch-moves.ts'
import { connect, startWork } from '../agent/connect-agent.ts'
import { startTeam } from '../change/start-team.ts'
import { startTestApp, type TestApp } from '../support.ts'

let app: TestApp
let stopWatching: () => Promise<void>
beforeAll(async () => {
  app = await startTestApp()
  stopWatching = watchMoves(app.services, 300)
})
afterAll(async () => {
  await stopWatching()
  await app.stop()
})

const settle = () => new Promise((resolve) => setTimeout(resolve, 700))

it('tells the next person when it can start, not when it is passed', async () => {
  const { addPerson, createIssue, send } = await startTeam(app)
  const theo = await addPerson('Theo')
  const endpoint = `https://fcm.googleapis.com/fcm/send/${randomUUID()}`
  const device = { endpoint, keys: { p256dh: 'public', auth: 'secret' } }
  await send('/notifications/devices', device, undefined, theo.cookie)
  const readTitles = () =>
    app.pushes.filter((push) => push.device.endpoint === endpoint).map(({ message }) => message)

  const deposit = await createIssue({ title: 'Deposit' })
  const launch = await createIssue({ title: 'Launch', waitsOnIds: [deposit.id] })
  await send(`/issues/${launch.id}/pass`, { holderId: theo.id, nextStep: 'Press the button' })
  await settle()
  expect(readTitles()).toEqual([])

  await send(`/issues/${deposit.id}`, { status: 'done' }, 'PATCH')
  await vi.waitFor(() => expect(readTitles()).toHaveLength(1), 3000)
  expect(readTitles()).toMatchObject([
    { title: `APP-${launch.number} can start now`, body: 'Launch\nPress the button' },
  ])
})

it('lets apps read and change what an issue waits on', async () => {
  const work = await startWork(app)
  const { call } = await connect(app, work.agent.key)
  await call('create_issue', { title: 'Deposit' })
  await call('create_issue', { title: 'Launch', waitingOn: ['APP-1'] })
  expect(JSON.parse((await call('read_issue', { issue: 'APP-2' })).text)).toMatchObject({
    waitingOn: ['APP-1'],
  })
  expect(JSON.parse((await call('read_issue', { issue: 'APP-1' })).text)).toMatchObject({
    holdsUp: [{ issue: 'APP-2' }],
  })
  expect((await call('update_issue', { issue: 'APP-1', waitingOn: ['APP-2'] })).isError).toBe(true)
  expect((await call('update_issue', { issue: 'APP-2', waitingOn: [] })).isError).toBe(false)
})
