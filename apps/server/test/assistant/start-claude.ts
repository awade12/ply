// Stands in for Anthropic: it accepts one key, answers with the turns a test wrote down, and keeps what it was sent.
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'

type Block =
  | { type: 'text'; text: string }
  | { type: 'thinking'; thinking: string; signature: string }
  | { type: 'server_tool_use'; id: string; name: string; input: Record<string, unknown> }
  | { type: 'tool_use'; id: string; name: string; input: Record<string, unknown> }

type Answer = { content: Block[]; reason?: string; container?: string; refusal?: string }

export type SentRequest = {
  model: string
  container?: string
  fallbacks?: string
  system: string
  tools: { name: string }[]
  messages: { role: string; content: { type: string; [field: string]: unknown }[] }[]
}

export const goodKey = 'pretend-key-that-only-works-here'

export const say = (text: string): Answer => ({ content: [{ type: 'text', text }] })

export const refuse = (refusal: string): Answer => ({ content: [], refusal })

export const openFile = (text: string): Answer => ({
  content: [
    { type: 'server_tool_use', id: 'opened', name: 'bash_code_execution', input: {} },
    { type: 'text', text },
  ],
  container: 'container_1',
})

export const use = (name: string, input: Record<string, unknown>, id = name): Answer => ({
  content: [
    { type: 'thinking', thinking: '', signature: `signed-${id}` },
    { type: 'tool_use', id, name, input },
  ],
  reason: 'tool_use',
})

function writeBlock(block: Block, index: number) {
  const start = { type: 'content_block_start', index }
  const delta = { type: 'content_block_delta', index }
  const stop = { type: 'content_block_stop', index }
  if (block.type === 'text') {
    return [
      { ...start, content_block: { type: 'text', text: '' } },
      { ...delta, delta: { type: 'text_delta', text: block.text } },
      stop,
    ]
  }
  if (block.type === 'thinking') {
    return [
      { ...start, content_block: { type: 'thinking', thinking: '', signature: '' } },
      { ...delta, delta: { type: 'signature_delta', signature: block.signature } },
      stop,
    ]
  }
  const partial = JSON.stringify(block.input)
  return [
    { ...start, content_block: { ...block, input: {} } },
    { ...delta, delta: { type: 'input_json_delta', partial_json: partial } },
    stop,
  ]
}

function writeAnswer({ content, reason = 'end_turn', container }: Answer, model: string) {
  const place = container ? { container: { id: container, expires_at: '' } } : {}
  const usage = { input_tokens: 1, output_tokens: 1 }
  const message = { id: 'msg_1', type: 'message', role: 'assistant', model, content: [], usage }
  const events = [
    { type: 'message_start', message: { ...message, stop_reason: null, stop_sequence: null } },
    ...content.flatMap(writeBlock),
    { type: 'message_delta', delta: { stop_reason: reason, stop_sequence: null, ...place }, usage },
    { type: 'message_stop' },
  ]
  return events.map((event) => `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`).join('')
}

export async function startClaude() {
  const sent: SentRequest[] = []
  const uploads: string[] = []
  const deleted: string[] = []
  const answers: Answer[] = []
  const server = createServer(async (request, response) => {
    let raw = ''
    for await (const part of request) raw += part
    if (request.headers.authorization !== `Bearer ${goodKey}`) {
      const error = { type: 'authentication_error', message: 'invalid x-api-key' }
      response.writeHead(401, { 'content-type': 'application/json' })
      return response.end(JSON.stringify({ type: 'error', error }))
    }
    if (request.url?.startsWith('/v1/files')) {
      const id = request.url.split('/')[3]
      if (id) deleted.push(id)
      else uploads.push(raw)
      response.writeHead(200, { 'content-type': 'application/json' })
      return response.end(JSON.stringify({ id: id ?? `file_${uploads.length}`, type: 'file' }))
    }
    if (request.method === 'GET') {
      response.writeHead(200, { 'content-type': 'application/json' })
      return response.end(JSON.stringify({ data: [], has_more: false }))
    }
    const body: SentRequest = JSON.parse(raw)
    sent.push(body)
    const answer = answers.shift() ?? say('Nothing left to say')
    if (answer.refusal) {
      const error = { type: 'invalid_request_error', message: answer.refusal }
      response.writeHead(400, { 'content-type': 'application/json' })
      return response.end(JSON.stringify({ type: 'error', error }))
    }
    response.writeHead(200, { 'content-type': 'text/event-stream' })
    return response.end(writeAnswer(answer, body.model))
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address() as AddressInfo
  return {
    url: `http://127.0.0.1:${port}`,
    sent,
    uploads,
    deleted,
    willAnswer: (...next: Answer[]) => answers.push(...next),
    stop: () => server.close(),
  }
}
