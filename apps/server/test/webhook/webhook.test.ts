// One file on purpose: files run side by side, and would deliver each other's messages.
import { createHmac } from 'node:crypto'
import { and, eq, isNotNull, webhookDelivery } from '@tracker/database'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { messages } from '../../src/webhook/message/message-shapes.ts'
import { isPublicAddress, postSafely } from '../../src/webhook/send/post-safely.ts'
import { startTestApp, type TestApp } from '../support.ts'
import { deliverAll, startReceiver, startWebhook } from './start-receiver.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp()
})
afterAll(() => app.stop())

const everything = ['moves', 'issues', 'comments', 'projects', 'cycles']

const makeDue = (webhookId: string, change = {}) =>
  app.database
    .update(webhookDelivery)
    .set({ nextAttemptAt: new Date(0), ...change })
    .where(and(eq(webhookDelivery.webhookId, webhookId), isNotNull(webhookDelivery.nextAttemptAt)))

describe('webhooks', () => {
  it('says whose move it is, signed so the tool can trust it', async () => {
    const { receiver, id, send, call, team, addPerson } = await startWebhook(app, ['moves'])
    const theo = await addPerson('Theo')
    const { body: issue } = await call('/issues', { teamId: team.id, title: 'Check the backup' })
    await call(`/issues/${issue.key}/pass`, { holderId: theo.id, nextStep: 'It failed' })
    await deliverAll(app)

    expect(receiver.read()).toHaveLength(1)
    const [message] = receiver.read()
    expect(message).toMatchObject({
      type: 'move.started',
      text: 'It’s Theo’s move on APP-1: Check the backup. Next: It failed',
      actor: { name: 'Sana' },
      through: 'Night script',
      data: { issue: { key: 'APP-1', holderId: theo.id } },
    })

    const { secret } = (await send(`/webhooks/${id}/secret`)).body
    const [{ headers, raw } = { headers: {}, raw: '' }] = receiver.received
    const key = Buffer.from(secret.replace('whsec_', ''), 'base64')
    const signed = `${headers['webhook-id']}.${headers['webhook-timestamp']}.${raw}`
    const signature = createHmac('sha256', key).update(signed).digest('base64')
    expect(headers['webhook-signature']).toBe(`v1,${signature}`)
    expect(headers['webhook-id']).toBe(message.id)
    receiver.stop()
  })

  it('stays quiet about a move that was taken back or has to wait', async () => {
    const { receiver, call, team, addPerson } = await startWebhook(app, ['moves'])
    const theo = await addPerson('Theo')
    const create = async (title: string) =>
      (await call('/issues', { teamId: team.id, title })).body.id
    const [first, second] = [await create('First'), await create('Second')]
    await call(`/issues/${first}/pass`, { holderId: theo.id })
    await call(`/issues/${first}/pass`, { holderId: null })
    await call(`/issues/${second}`, { waitsOnIds: [first] }, 'PATCH')
    await call(`/issues/${second}/pass`, { holderId: theo.id })
    await deliverAll(app)
    expect(receiver.read()).toEqual([])

    await call(`/issues/${first}`, { status: 'done' }, 'PATCH')
    await deliverAll(app)
    expect(receiver.read().map(({ text }) => text)).toEqual(['It’s Theo’s move on APP-2: Second'])
    receiver.stop()
  })

  it('sends every kind of change in the shape the reference promises', async () => {
    const { receiver, id, send, call, team } = await startWebhook(app, everything)
    const { body: issue } = await call('/issues', { teamId: team.id, title: 'Bell' })
    await call(`/issues/${issue.id}`, { priority: 'high' }, 'PATCH')
    await call(`/issues/${issue.id}/comments`, { text: 'It **rings**' })
    const { body: project } = await call('/projects', { name: 'Docks' })
    await call(`/projects/${project.id}`, { summary: 'Better' }, 'PATCH')
    const dates = { startsOn: '2026-12-21', weeks: 1 }
    const { body: cycle } = await call('/cycles', { teamId: team.id, ...dates })
    await deliverAll(app)
    await call(`/cycles/${cycle.id}/finish`, { today: '2026-12-28', leftovers: 'no-cycle' })
    await call(`/issues/${issue.id}`, undefined, 'DELETE')
    await call(`/projects/${project.id}`, undefined, 'DELETE')
    await deliverAll(app)
    await call(`/issues/${issue.id}/restore`, undefined, 'POST')
    await call(`/projects/${project.id}/restore`, undefined, 'POST')
    await deliverAll(app)
    expect((await send(`/webhooks/${id}/test`, undefined, 'POST')).body).toEqual({ problem: null })

    const sent = receiver.read()
    const types = new Set(sent.map(({ type }) => type))
    const expected = messages.map(({ type }) => type).filter((type) => type !== 'move.started')
    for (const type of expected) expect([...types]).toContain(type)
    for (const message of sent) {
      const shape = messages.find(({ type }) => type === message.type)?.shape
      expect(shape?.safeParse(message).error).toBeUndefined()
    }
    const find = (type: string) => sent.find((message) => message.type === type)
    expect(find('issue.updated').data.changed).toEqual(['priority'])
    expect(find('comment.created').text).toBe('Sana commented on APP-1: Bell. It rings')
    expect(find('issue.deleted').data).toEqual({ issue: { id: issue.id, key: 'APP-1' } })
    receiver.stop()
  })

  it('sends the finished text after someone stops typing', async () => {
    const { receiver, id, call, team } = await startWebhook(app, ['issues'])
    const { body: issue } = await call('/issues', { teamId: team.id, title: 'Notes' })
    const write = (description: string) => call(`/issues/${issue.id}`, { description }, 'PATCH')
    await write('One')
    await deliverAll(app)
    await write('One two')
    await write('One two three')
    await deliverAll(app)
    expect(receiver.received).toHaveLength(2)
    await makeDue(id)
    await deliverAll(app)
    const descriptions = receiver.read().map(({ data }) => data.issue.description)
    expect(descriptions).toContain('One two three')
    expect(descriptions).not.toContain('One two')
    receiver.stop()
  })
})

describe('when a webhook has trouble', () => {
  it('tries again with the same id until it arrives', async () => {
    const { receiver, id, call, team, readWebhook } = await startWebhook(app, ['issues'])
    receiver.answer.status = 500
    await call('/issues', { teamId: team.id, title: 'Bell' })
    await deliverAll(app)
    const [waiting] = (await readWebhook()).deliveries
    expect(waiting).toMatchObject({ attempts: 1, problem: 'It answered with 500' })
    expect(new Date(waiting.nextAttemptAt).getTime()).toBeGreaterThan(Date.now())

    receiver.answer.status = 200
    await makeDue(id)
    await deliverAll(app)
    const [arrived] = (await readWebhook()).deliveries
    expect(arrived).toMatchObject({ attempts: 2, nextAttemptAt: null, problem: null })
    const ids = receiver.read().map((message) => message.id)
    expect(new Set(ids).size).toBe(1)
    receiver.stop()
  })

  it('turns itself off after the last try, and can be turned on again', async () => {
    const { receiver, id, send, call, team, readWebhook } = await startWebhook(app, ['issues'])
    receiver.answer.status = 302
    await call('/issues', { teamId: team.id, title: 'Bell' })
    await makeDue(id, { attempts: 7 })
    await deliverAll(app)
    const stopped = await readWebhook()
    expect(stopped).toMatchObject({ isOn: false, stoppedAt: expect.any(String) })
    expect(stopped.deliveries[0]).toMatchObject({ attempts: 8, nextAttemptAt: null })

    await call('/issues', { teamId: team.id, title: 'Unheard' })
    await send(`/webhooks/${id}`, { isOn: true }, 'PATCH')
    expect(await readWebhook()).toMatchObject({ isOn: true, stoppedAt: null })
    receiver.answer.status = 410
    await call('/issues', { teamId: team.id, title: 'Heard' })
    await deliverAll(app)
    expect((await readWebhook()).isOn).toBe(false)
    expect(receiver.read().map(({ data }) => data.issue.title)).not.toContain('Unheard')
    receiver.stop()
  })

  it('belongs to owners and admins of that workspace', async () => {
    const { receiver, id, send, webhooks, addPerson } = await startWebhook(app, ['issues'])
    const theo = await addPerson('Theo')
    const outsider = await app.signIn('Mallory')
    const input = { url: receiver.url, topics: ['issues'] }
    expect((await send(webhooks, input, 'POST', theo.cookie)).status).toBe(403)
    expect((await send(webhooks, undefined, 'GET', theo.cookie)).status).toBe(403)
    for (const [path, method] of [
      [`/webhooks/${id}/secret`, 'GET'],
      [`/webhooks/${id}/test`, 'POST'],
      [`/webhooks/${id}`, 'DELETE'],
    ] as const) {
      expect((await send(path, undefined, method, outsider.cookie)).status).toBe(404)
      expect((await send(path, undefined, method, theo.cookie)).status).toBe(403)
    }
    expect((await send(webhooks, { ...input, url: 'file:///etc/passwd' })).status).toBe(400)
    expect(receiver.received).toHaveLength(0)
    receiver.stop()
  })

  it('never reaches into the server’s own network', async () => {
    const { url, received, stop } = await startReceiver()
    const { port } = new URL(url)
    const post = (address: string) =>
      postSafely({ url: address, body: '{}', headers: {} }, false).catch(({ message }) => message)
    expect(await post(url)).toContain('https://')
    for (const host of ['127.0.0.1', '[::1]', 'localhost', '2130706433', '[::ffff:127.0.0.1]']) {
      expect(await post(`https://${host}:${port}`)).toBe('This address is inside a private network')
    }
    const inside = [
      '10.1.2.3',
      '172.20.0.1',
      '192.168.1.1',
      '169.254.169.254',
      'fd00::1',
      'fe80::1',
    ]
    expect(inside.filter(isPublicAddress)).toEqual([])
    expect(['1.1.1.1', '2606:4700:4700::1111'].every(isPublicAddress)).toBe(true)
    expect(received).toHaveLength(0)
    stop()
  })
})
