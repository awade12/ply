// The key is locked with AUTH_SECRET. A person has one chat with the Ply agent in each workspace.
// Its setup and messages are only ever added to, because the provider refuses a conversation that was edited.
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core'
import { user } from '../account/sign-in.ts'
import { organization } from '../workspace.ts'

const moment = () => timestamp({ withTimezone: true })

const organizationId = () =>
  text()
    .notNull()
    .references(() => organization.id, { onDelete: 'cascade' })

const userId = () =>
  text()
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' })

export const assistantKey = pgTable(
  'assistant_key',
  {
    organizationId: organizationId(),
    userId: userId(),
    lockedKey: text().notNull(),
    isShared: boolean().default(false).notNull(),
    createdAt: moment().defaultNow().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.organizationId, table.userId] }),
    index().on(table.userId),
  ],
)

export const assistantChat = pgTable(
  'assistant_chat',
  {
    id: uuid().primaryKey().defaultRandom(),
    organizationId: organizationId(),
    userId: userId(),
    setup: jsonb().notNull(),
    workingSince: moment(),
    createdAt: moment().defaultNow().notNull(),
  },
  (table) => [unique().on(table.organizationId, table.userId), index().on(table.userId)],
)

export const assistantMessage = pgTable(
  'assistant_message',
  {
    chatId: uuid()
      .notNull()
      .references(() => assistantChat.id, { onDelete: 'cascade' }),
    position: integer().notNull(),
    content: jsonb().notNull(),
  },
  (table) => [primaryKey({ columns: [table.chatId, table.position] })],
)
