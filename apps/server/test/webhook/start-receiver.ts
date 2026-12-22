import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { deliverDue } from '../../src/webhook/send/deliver.ts'
import { startKey } from '../public-api/start-key.ts'
import type { TestApp } from '../support.ts'

type Received = { headers: Record<string, unknown>; raw: string }

export async function startReceiver() {
  const received: Received[] = []
  const answer = { status: 200 }
  const server = createServer(async (request, response) => {
    let raw = ''
    for await (const part of request) raw += part
    received.push({ headers: request.headers, raw })
    response.writeHead(answer.status, { location: '/elsewhere' }).end()
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address() as AddressInfo
  return {
    received,
    answer,
    url: `http://127.0.0.1:${port}/ply`,
    read: () => received.map(({ raw }) => JSON.parse(raw)),
    stop: () => server.close(),
  }
}

export async function deliverAll({ services }: TestApp) {
  while ((await deliverDue(services)).hasMore);
}

export async function startWebhook(app: TestApp, topics: string[]) {
  const start = await startKey(app)
  const receiver = await startReceiver()
  const webhooks = `/workspaces/${start.organizationId}/webhooks`
  const { body } = await start.send(webhooks, { url: receiver.url, topics })
  const id: string = body.id
  const readWebhook = async () => (await start.send(webhooks)).body[0]
  return { ...start, receiver, webhooks, id, readWebhook }
}
