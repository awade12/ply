// A delivery without nextAttemptAt is finished: it either arrived or Ply gave up on it.
import type { WebhookTopic } from '@tracker/contract'
import {
  bigint,
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'
import { user } from '../account/sign-in.ts'
import { event } from '../issue.ts'
import { organization } from '../workspace.ts'

const moment = () => timestamp({ withTimezone: true })

export const webhook = pgTable(
  'webhook',
  {
    id: uuid().primaryKey().defaultRandom(),
    organizationId: text()
      .notNull()
      .references(() => organization.id, { onDelete: 'cascade' }),
    creatorId: text().references(() => user.id, { onDelete: 'set null' }),
    url: text().notNull(),
    topics: jsonb().$type<WebhookTopic[]>().notNull(),
    isOn: boolean().default(true).notNull(),
    stoppedAt: moment(),
    createdAt: moment().defaultNow().notNull(),
  },
  (table) => [index().on(table.organizationId)],
)

export const webhookDelivery = pgTable(
  'webhook_delivery',
  {
    id: uuid().primaryKey().defaultRandom(),
    webhookId: uuid()
      .notNull()
      .references(() => webhook.id, { onDelete: 'cascade' }),
    eventId: bigint({ mode: 'number' })
      .notNull()
      .references(() => event.id, { onDelete: 'cascade' }),
    type: text().notNull(),
    attempts: integer().default(0).notNull(),
    nextAttemptAt: moment().defaultNow(),
    deliveredAt: moment(),
    problem: text(),
    createdAt: moment().defaultNow().notNull(),
  },
  (table) => [
    index().on(table.nextAttemptAt),
    index().on(table.webhookId, table.createdAt),
    index().on(table.eventId),
  ],
)
