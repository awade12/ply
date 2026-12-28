// Works until Claude has answered, or until it wants something that needs a yes from the person.
// Claude's step is saved before its tools run, so a yes always belongs to exactly what the person saw.
import type {
  BetaContentBlockParam,
  BetaToolResultBlockParam,
} from '@anthropic-ai/sdk/resources/beta'
import { type ChatModel, findToday, type TakeTurnInput, type TurnNews } from '@tracker/contract'
import { HTTPException } from 'hono/http-exception'
import type { Services } from '../../services.ts'
import { declined, describeChat, needsYes } from '../describe/describe-chat.ts'
import { readCalls } from '../describe/read-messages.ts'
import { addFiles, closeFiles } from '../files/add-files.ts'
import { describeFileProblem } from '../files/file-problem.ts'
import { findAssistantKey } from '../key/assistant-key.ts'
import { readChoices } from '../key/assistant-settings.ts'
import { askClaude, createSetup } from './ask-claude.ts'
import {
  addMessage,
  claimChat,
  keepContainer,
  loadChat,
  type OpenChat,
  startChat,
  undoMessages,
} from './chat-store.ts'
import { type OpenTools, openTools } from './open-tools.ts'

export type Person = { userId: string; name: string; organizationId: string }

type Turn = {
  services: Services
  person: Person
  input: TakeTurnInput
  signal: AbortSignal
  send: (news: TurnNews) => Promise<unknown>
}

type Work = Omit<Turn, 'input'> & {
  chat: OpenChat
  tools: OpenTools
  asksFirst: boolean
  model: ChatModel
}

const maxSteps = 40
const unanswered = 'This didn’t get an answer. Check what is saved before you try it again.'

const noAnswer = 'I didn’t get to answer that.'

const refuse = (message: string) => new HTTPException(422, { message })

async function requireAccess(services: Services, person: Person) {
  await readChoices(services.database, person)
  const key = await findAssistantKey(services, person)
  if (!key) throw refuse('Connect your own AI in Settings, under Ply agent.')
  return { apiKey: key.secret, baseURL: services.environment.CLAUDE_API_URL }
}

async function openChat({ services, person, input }: Turn, tools: OpenTools) {
  const { database } = services
  if (input.kind === 'ask') {
    await startChat(database, person, createSetup(tools.instructions, tools.list))
  }
  const chat = await loadChat(database, person)
  if (!chat) throw refuse('This chat is gone. Start a new one.')
  return chat
}

async function runCalls({ chat, tools, asksFirst }: Work, answers: Record<string, boolean> = {}) {
  const results: BetaToolResultBlockParam[] = []
  for (const call of readCalls(chat.messages.at(-1))) {
    const isAllowed = answers[call.id] ?? !needsYes(tools, call, asksFirst)
    const no = { type: 'tool_result', tool_use_id: call.id, content: declined } as const
    results.push(isAllowed ? await tools.run(call) : no)
  }
  return results
}

async function addInput(work: Work, input: TakeTurnInput) {
  const { services, person, chat } = work
  const { database } = services
  const waiting = readCalls(chat.messages.at(-1))
  if (input.kind === 'answer') {
    if (waiting.length === 0) throw refuse('This was already answered')
    const content = await runCalls(work, input.answers)
    return addMessage(database, chat, { role: 'user', content })
  }
  const content: BetaContentBlockParam[] = waiting.map(({ id }) => ({
    type: 'tool_result',
    tool_use_id: id,
    content: unanswered,
    is_error: true,
  }))
  if (input.kind === 'ask') {
    const page = input.page ? ` They are looking at ${input.page}.` : ''
    const added = await addFiles(await requireAccess(services, person), chat.messages, input.files)
    content.push({ type: 'text', text: `Today is ${findToday(input.timeZone)}.${page}` })
    content.push(...added.blocks, { type: 'text', text: input.text })
    if (chat.messages.at(-1)?.role === 'system') {
      await addMessage(database, chat, { role: 'assistant', content: noAnswer })
    }
    await addMessage(database, chat, { role: 'user', content })
    if (added.tool) await addMessage(database, chat, added.tool)
    return
  }
  if (content.length > 0) return addMessage(database, chat, { role: 'user', content })
  if (chat.messages.at(-1)?.role === 'assistant') throw refuse('There is nothing to try again')
}

async function takeSteps(work: Work) {
  const { services, person, chat, tools, asksFirst, model, signal, send } = work
  const { database } = services
  const { userId: id, organizationId } = person
  const viewer = { id, organizationId }
  const sendChat = async () => {
    const described = { database, viewer, messages: chat.messages, tools, asksFirst }
    await send({ chat: await describeChat(described) })
  }

  for (let step = 0; step < maxSteps && !signal.aborted; step += 1) {
    await sendChat()
    const { content, container } = await askClaude({
      access: await requireAccess(services, person),
      model,
      setup: chat.setup,
      messages: chat.messages,
      signal,
      onText: (text) => void send({ text }),
      onRestart: () => void sendChat(),
    })
    await addMessage(database, chat, { role: 'assistant', content })
    await keepContainer(database, chat, container)
    const calls = readCalls(chat.messages.at(-1))
    const isWaiting = calls.some((call) => needsYes(tools, call, asksFirst))
    if (calls.length === 0 || isWaiting) return sendChat()
    await addMessage(database, chat, { role: 'user', content: await runCalls(work) })
  }
  await sendChat()
}

async function answerInput(work: Work, input: TakeTurnInput) {
  const { services, person, chat, send } = work
  const start = chat.messages.length
  await addInput(work, input)
  const end = chat.messages.length
  try {
    await takeSteps(work)
  } catch (error) {
    const hasFiles = input.kind === 'ask' && input.files.length > 0
    const problem = hasFiles && chat.messages.length === end && describeFileProblem(error)
    if (!problem) throw error
    await closeFiles(await requireAccess(services, person), chat.messages.slice(start))
    await undoMessages(services.database, chat, start)
    await send({ error: problem, isUndone: true })
  }
}

export async function runTurn(turn: Turn) {
  const { services, person, input, signal, send } = turn
  const { database, environment, storage } = services
  const actor = { ...person, id: person.userId, agent: null }
  await requireAccess(services, person)
  const tools = await openTools({ database, storage, address: environment.APP_URL, actor })
  try {
    const { id } = await openChat(turn, tools)
    const release = await claimChat(database, id)
    try {
      const chat = await openChat(turn, tools)
      const choices = await readChoices(database, person)
      const work = { services, person, signal, send, chat, tools, ...choices }
      await answerInput(work, input)
    } finally {
      await release()
    }
  } finally {
    await tools.close()
  }
}
