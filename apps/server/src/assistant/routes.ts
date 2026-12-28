// The browser can't be trusted with the chat, so it only sends what the person typed or answered.
import { zValidator } from '@hono/zod-validator'
import {
  type AssistantChat,
  connectAssistantInput,
  maxChatFileBytes,
  type TurnNews,
  takeTurnInput,
  updateAssistantInput,
} from '@tracker/contract'
import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { createMiddleware } from 'hono/factory'
import { HTTPException } from 'hono/http-exception'
import { requireMember } from '../account/access.ts'
import { requireUser, type SignedIn } from '../account/session.ts'
import { keyInUse } from '../api-key/key-in-use.ts'
import { appName } from '../live/record-event.ts'
import { openStream } from '../live/stream/open-stream.ts'
import type { Services } from '../services.ts'
import { loadChat, removeChat } from './chat/chat-store.ts'
import { openTools } from './chat/open-tools.ts'
import { type Person, runTurn } from './chat/run-turn.ts'
import { describeChat } from './describe/describe-chat.ts'
import { closeFiles } from './files/add-files.ts'
import { findAssistantKey, removeAssistantKey, saveAssistantKey } from './key/assistant-key.ts'
import {
  changeAssistantSettings,
  readAssistantSettings,
  readChoices,
} from './key/assistant-settings.ts'
import { checkKey, explainProblem } from './key/claude.ts'

const aliveMilliseconds = 20_000
const refuseLarge = bodyLimit({
  maxSize: Math.ceil((maxChatFileBytes * 4) / 3) + 1024 * 1024,
  onError: () => {
    throw new HTTPException(413, { message: 'Files can be up to 30 MB together' })
  },
})
const emptyChat: AssistantChat = { entries: [], questions: [], isUnfinished: false }

function describeError(error: unknown) {
  if (error instanceof HTTPException) return error.message
  const explained = explainProblem(error)
  if (!explained) console.error(error)
  return explained ?? 'Something went wrong. Try again.'
}

async function readChat({ database, environment, storage }: Services, person: Person) {
  const chat = await loadChat(database, person)
  if (!chat) return emptyChat
  const { organizationId, userId } = person
  const actor = { id: userId, name: person.name, organizationId, agent: null }
  const tools = await openTools({ database, storage, address: environment.APP_URL, actor })
  const { asksFirst } = await readChoices(database, person)
  const { messages } = chat
  return describeChat({ database, viewer: actor, messages, tools, asksFirst }).finally(tools.close)
}

async function dropChat(services: Services, person: Person) {
  const { database, environment } = services
  const [chat, key] = await Promise.all([
    loadChat(database, person),
    findAssistantKey(services, person),
  ])
  await removeChat(database, person)
  const access = key && { apiKey: key.secret, baseURL: environment.CLAUDE_API_URL }
  if (chat && access) await closeFiles(access, chat.messages)
}

export function createAssistantRoutes(services: Services) {
  const { database } = services
  const signedIn = requireUser(services)
  const asMember = createMiddleware<{ Variables: SignedIn['Variables'] & { person: Person } }>(
    async (context, next) => {
      const organizationId = context.req.param('organizationId') ?? ''
      const { id: userId, name } = context.var.user
      await requireMember(database, organizationId, userId)
      context.set('person', { userId, name, organizationId })
      await next()
    },
  )
  const path = '/workspaces/:organizationId/assistant'

  return new Hono()
    .get(path, signedIn, asMember, async (context) =>
      context.json(await readAssistantSettings(services, context.var.person)),
    )
    .patch(path, signedIn, asMember, zValidator('json', updateAssistantInput), async (context) => {
      await changeAssistantSettings(database, context.var.person, context.req.valid('json'))
      return context.json(await readAssistantSettings(services, context.var.person))
    })
    .put(
      `${path}/key`,
      signedIn,
      asMember,
      zValidator('json', connectAssistantInput),
      async (context) => {
        const { key } = context.req.valid('json')
        await checkKey({ apiKey: key, baseURL: services.environment.CLAUDE_API_URL })
        await saveAssistantKey(services, context.var.person, key)
        return context.json(await readAssistantSettings(services, context.var.person))
      },
    )
    .delete(`${path}/key`, signedIn, asMember, async (context) => {
      await removeAssistantKey(database, context.var.person)
      return context.json(await readAssistantSettings(services, context.var.person))
    })
    .get(`${path}/chat`, signedIn, asMember, async (context) =>
      context.json(await readChat(services, context.var.person)),
    )
    .delete(`${path}/chat`, signedIn, asMember, async (context) => {
      await dropChat(services, context.var.person)
      return context.json(emptyChat)
    })
    .post(
      `${path}/chat`,
      signedIn,
      asMember,
      refuseLarge,
      zValidator('json', takeTurnInput),
      (context) => {
        const { person } = context.var
        const input = context.req.valid('json')
        return openStream(context, async (stream) => {
          const stopped = new AbortController()
          const send = (news: TurnNews) => stream.writeSSE({ data: JSON.stringify(news) })
          const alive = setInterval(
            () => void stream.writeSSE({ event: 'heartbeat', data: '' }),
            aliveMilliseconds,
          )
          stream.onAbort(() => stopped.abort())
          try {
            await keyInUse.run({ organizationId: person.organizationId }, () =>
              appName.run('Ply agent', () =>
                runTurn({ services, person, input, signal: stopped.signal, send }),
              ),
            )
          } catch (error) {
            if (!stopped.signal.aborted) await send({ error: describeError(error) })
          } finally {
            clearInterval(alive)
          }
        })
      },
    )
}
