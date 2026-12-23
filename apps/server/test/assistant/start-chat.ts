import type { AssistantChat, ChatFile, TurnNews, TurnRequest } from '@tracker/contract'
import { startWork } from '../agent/connect-agent.ts'
import type { TestApp } from '../support.ts'
import { goodKey } from './start-claude.ts'

export async function takeTurn(app: TestApp, cookie: string, path: string, input: TurnRequest) {
  const response = await app.send(`/api${path}/chat`, input, cookie)
  const text = await response.text()
  if (!response.ok) throw new Error(`${response.status} ${text}`)
  const news = text
    .split('\n')
    .filter((line) => line.startsWith('data: {'))
    .map((line): TurnNews => JSON.parse(line.slice('data: '.length)))
  const chat = news.findLast((each): each is { chat: AssistantChat } => 'chat' in each)?.chat
  const error = news.findLast((each): each is { error: string } => 'error' in each)?.error
  return { chat, error, news }
}

export async function startAssistant(app: TestApp) {
  const work = await startWork(app)
  const path = `/workspaces/${work.organizationId}/assistant`
  const change = async (method: string, end: string, body?: unknown, cookie = work.cookie) => {
    const response = await app.send(`/api${path}${end}`, body, cookie, method)
    return { status: response.status, body: await response.json() }
  }
  const connected = await change('PUT', '/key', { key: goodKey })
  if (connected.status !== 200) throw new Error(JSON.stringify(connected.body))
  const ask = (text: string, page?: string, files?: ChatFile[]) =>
    takeTurn(app, work.cookie, path, { kind: 'ask', text, page, files })
  const answer = (answers: Record<string, boolean>) =>
    takeTurn(app, work.cookie, path, { kind: 'answer', answers })
  return { ...work, path, change, ask, answer }
}
