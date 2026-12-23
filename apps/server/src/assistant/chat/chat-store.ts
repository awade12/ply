// Only one turn can run in a chat at a time, or a yes that was clicked twice would run twice.
// A running turn keeps saying it's alive, so a server that stopped halfway doesn't block the chat.
import type { BetaMessageParam } from '@anthropic-ai/sdk/resources/beta'
import {
  and,
  asc,
  assistantChat,
  assistantMessage,
  type Database,
  eq,
  gte,
  isNull,
  lt,
  or,
} from '@tracker/database'
import { HTTPException } from 'hono/http-exception'
import type { ChatSetup } from './ask-claude.ts'

type Owner = { organizationId: string; userId: string }

const aliveMilliseconds = 60_000

export type OpenChat = { id: string; setup: ChatSetup; messages: BetaMessageParam[] }

export async function loadChat(
  database: Database,
  { organizationId, userId }: Owner,
): Promise<OpenChat | undefined> {
  const [found] = await database
    .select({ id: assistantChat.id, setup: assistantChat.setup })
    .from(assistantChat)
    .where(and(eq(assistantChat.organizationId, organizationId), eq(assistantChat.userId, userId)))
  if (!found) return undefined
  const rows = await database
    .select({ content: assistantMessage.content })
    .from(assistantMessage)
    .where(eq(assistantMessage.chatId, found.id))
    .orderBy(asc(assistantMessage.position))
  return {
    id: found.id,
    setup: found.setup as ChatSetup,
    messages: rows.map(({ content }) => content as BetaMessageParam),
  }
}

export async function startChat(database: Database, owner: Owner, setup: ChatSetup) {
  await database
    .insert(assistantChat)
    .values({ ...owner, setup })
    .onConflictDoNothing()
}

export async function removeChat(database: Database, { organizationId, userId }: Owner) {
  await database
    .delete(assistantChat)
    .where(and(eq(assistantChat.organizationId, organizationId), eq(assistantChat.userId, userId)))
}

export async function addMessage(database: Database, chat: OpenChat, message: BetaMessageParam) {
  await database
    .insert(assistantMessage)
    .values({ chatId: chat.id, position: chat.messages.length, content: message })
  chat.messages.push(message)
}

export async function undoMessages(database: Database, chat: OpenChat, start: number) {
  await database
    .delete(assistantMessage)
    .where(and(eq(assistantMessage.chatId, chat.id), gte(assistantMessage.position, start)))
  chat.messages.splice(start)
}

export async function keepContainer(database: Database, chat: OpenChat, container?: string) {
  if (chat.setup.container === container) return
  chat.setup = { ...chat.setup, container }
  await database
    .update(assistantChat)
    .set({ setup: chat.setup })
    .where(eq(assistantChat.id, chat.id))
}

export async function claimChat(database: Database, chatId: string) {
  const now = Date.now()
  const [claimed] = await database
    .update(assistantChat)
    .set({ workingSince: new Date(now) })
    .where(
      and(
        eq(assistantChat.id, chatId),
        or(
          isNull(assistantChat.workingSince),
          lt(assistantChat.workingSince, new Date(now - aliveMilliseconds)),
        ),
      ),
    )
    .returning({ id: assistantChat.id })
  if (!claimed) {
    throw new HTTPException(409, { message: 'Ply is still working on the last thing you asked' })
  }
  const heartbeat = setInterval(() => {
    database
      .update(assistantChat)
      .set({ workingSince: new Date() })
      .where(eq(assistantChat.id, chatId))
      .catch(console.error)
  }, aliveMilliseconds / 4)
  return async () => {
    clearInterval(heartbeat)
    await database
      .update(assistantChat)
      .set({ workingSince: null })
      .where(eq(assistantChat.id, chatId))
  }
}
