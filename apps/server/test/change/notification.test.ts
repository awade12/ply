import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { watchMoves } from '../../src/notification/move/watch-moves.ts'
import { startTestApp, type TestApp } from '../support.ts'
import { startTeam } from './start-team.ts'

let app: TestApp
let stopWatching: () => Promise<void>
beforeAll(async () => {
  app = await startTestApp({ canEmail: true })
  stopWatching = watchMoves(app.services, 300)
})
afterAll(async () => {
  await stopWatching()
  await app.stop()
})

const createDevice = () => ({
  endpoint: `https://fcm.googleapis.com/fcm/send/${randomUUID()}`,
  keys: { p256dh: 'public', auth: 'secret' },
})
const readPushes = (endpoint: string) =>
  app.pushes.filter(({ device }) => device.endpoint === endpoint).map(({ message }) => message)
const settle = () => new Promise((resolve) => setTimeout(resolve, 700))

async function startPair() {
  const work = await startTeam(app)
  const theo = await work.addPerson('Theo')
  const device = createDevice()
  const sendAsTheo = (path: string, body?: unknown, method?: string) =>
    work.send(path, body, method, theo.cookie)
  expect((await sendAsTheo('/notifications/devices', device)).status).toBe(201)
  const pass = (issueId: string, holderId: string | null, nextStep = '') =>
    work.send(`/issues/${issueId}/pass`, { holderId, nextStep })
  return { ...work, theo, device, sendAsTheo, pass }
}

it('tells the next person by push and email', async () => {
  const { theo, device, createIssue, pass } = await startPair()
  const issue = await createIssue({ title: 'Refund' })
  await pass(issue.id, theo.id, 'Check the total')

  await vi.waitFor(() => expect(readPushes(device.endpoint)).toHaveLength(1), 3000)
  expect(readPushes(device.endpoint)).toMatchObject([
    { title: `Sana passed you APP-${issue.number}`, body: 'Refund\nCheck the total' },
  ])
  await vi.waitFor(() => expect(app.emails.get(theo.email)).toContain('Check the total'))
})

it('sends one message for many issues and none for an issue taken back', async () => {
  const { theo, device, createIssue, pass, send, sendAsTheo } = await startPair()
  await sendAsTheo('/notifications', { byEmail: false }, 'PATCH')
  const issues = [await createIssue({ title: 'One' }), await createIssue({ title: 'Two' })]
  await send('/issues/change', {
    issueIds: issues.map(({ id }) => id),
    change: { holderId: theo.id },
  })
  await vi.waitFor(() => expect(readPushes(device.endpoint)).toHaveLength(1), 3000)
  expect(readPushes(device.endpoint)[0]?.title).toBe('Sana passed you 2 issues')

  const issue = await createIssue({ title: 'Three' })
  await pass(issue.id, theo.id)
  await pass(issue.id, null)
  await sendAsTheo(`/issues/${issue.id}/pass`, { holderId: theo.id })
  await settle()
  expect(readPushes(device.endpoint)).toHaveLength(1)
  expect(app.emails.get(theo.email)).not.toContain('passed you')
})

it('forgets devices that are gone, signed out or not real browsers', async () => {
  const { theo, device, createIssue, sendAsTheo } = await startPair()
  const readEndpoints = async () => (await sendAsTheo('/notifications')).body.endpoints
  expect(await readEndpoints()).toEqual([device.endpoint])

  app.goneEndpoints.add(device.endpoint)
  await createIssue({ title: 'Refund', holderId: theo.id })
  await vi.waitFor(async () => expect(await readEndpoints()).toEqual([]), 3000)

  await sendAsTheo('/notifications/devices', device)
  await sendAsTheo('/notifications/devices/forget', { endpoint: device.endpoint })
  expect(await readEndpoints()).toEqual([])

  const fake = { ...device, endpoint: 'https://127.0.0.1/fcm.googleapis.com' }
  expect((await sendAsTheo('/notifications/devices', fake)).status).toBe(400)
})
