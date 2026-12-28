// An agent is a user and a member like anyone else, so it can hold issues. Its agent row adds the key.
// teamIds holds the teams a member can see. Empty means every team.
// An API key belongs to one person and one workspace. Only its hash is kept.
import type { SavedSidebar } from '@tracker/contract'
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core'
import { user } from './account/sign-in.ts'

const moment = () => timestamp({ withTimezone: true })

export const organization = pgTable('organization', {
  id: text().primaryKey(),
  name: text().notNull(),
  slug: text().notNull().unique(),
  logo: text(),
  createdAt: moment().notNull(),
  metadata: text(),
})

const organizationId = () =>
  text()
    .notNull()
    .references(() => organization.id, { onDelete: 'cascade' })

const userId = () =>
  text()
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' })

export const member = pgTable(
  'member',
  {
    id: text().primaryKey(),
    organizationId: organizationId(),
    userId: userId(),
    role: text().default('member').notNull(),
    teamIds: uuid().array(),
    sidebar: jsonb().$type<SavedSidebar>().default({ order: [], hidden: [] }).notNull(),
    assistantAsksFirst: boolean().default(false).notNull(),
    assistantModel: text(),
    createdAt: moment().notNull(),
  },
  (table) => [unique().on(table.organizationId, table.userId), index().on(table.userId)],
)

export const invitation = pgTable(
  'invitation',
  {
    id: text().primaryKey(),
    organizationId: organizationId(),
    email: text().notNull(),
    role: text(),
    teamIds: uuid().array(),
    status: text().default('pending').notNull(),
    expiresAt: moment().notNull(),
    createdAt: moment().defaultNow().notNull(),
    inviterId: userId(),
  },
  (table) => [index().on(table.organizationId), index().on(table.email)],
)

export const team = pgTable(
  'team',
  {
    id: uuid().primaryKey().defaultRandom(),
    organizationId: organizationId(),
    name: text().notNull(),
    code: text().notNull(),
    issueCount: integer().default(0).notNull(),
    cycleCount: integer().default(0).notNull(),
    stuckAfterDays: integer(),
    hasCycles: boolean().default(true).notNull(),
    hasSort: boolean().default(true).notNull(),
    hasRecap: boolean().default(true).notNull(),
    hasRoadmap: boolean().default(true).notNull(),
    isRoadmapPublic: boolean().default(false).notNull(),
    roadmapName: text().unique(),
    createdAt: moment().defaultNow().notNull(),
  },
  (table) => [unique().on(table.organizationId, table.code)],
)

export const agent = pgTable(
  'agent',
  {
    userId: userId().primaryKey(),
    organizationId: organizationId(),
    responsibleId: text().references(() => user.id, { onDelete: 'set null' }),
    purpose: text().default('').notNull(),
    keyHash: text().unique(),
    lastSeenAt: moment(),
    createdAt: moment().defaultNow().notNull(),
  },
  (table) => [index().on(table.organizationId)],
)

export const apiKey = pgTable(
  'api_key',
  {
    id: uuid().primaryKey().defaultRandom(),
    organizationId: organizationId(),
    userId: userId(),
    name: text().notNull(),
    keyHash: text().notNull().unique(),
    lastUsedAt: moment(),
    createdAt: moment().defaultNow().notNull(),
  },
  (table) => [index().on(table.organizationId), index().on(table.userId)],
)
