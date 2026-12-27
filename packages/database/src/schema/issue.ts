import type {
  ReactionName,
  RepeatRhythm,
  SortChoice,
  TemplateIssue,
  ViewFilters,
} from '@tracker/contract'
import { sql } from 'drizzle-orm'
import {
  type AnyPgColumn,
  bigint,
  boolean,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'
import { user } from './account/sign-in.ts'
import { cycle, project, projectColor } from './plan.ts'
import { organization, team } from './workspace.ts'

const moment = () => timestamp({ withTimezone: true })

export const issueStatus = pgEnum('issue_status', [
  'backlog',
  'todo',
  'in-progress',
  'in-review',
  'done',
])

export const issuePriority = pgEnum('issue_priority', ['none', 'low', 'medium', 'high', 'urgent'])

export const issue = pgTable(
  'issue',
  {
    id: uuid().primaryKey().defaultRandom(),
    teamId: uuid()
      .notNull()
      .references(() => team.id, { onDelete: 'cascade' }),
    number: integer().notNull(),
    title: text().notNull(),
    description: text().default('').notNull(),
    status: issueStatus().default('todo').notNull(),
    position: doublePrecision().default(0).notNull(),
    priority: issuePriority().default('none').notNull(),
    holderId: text().references(() => user.id, { onDelete: 'set null' }),
    heldSince: moment(),
    passerId: text().references(() => user.id, { onDelete: 'set null' }),
    nextStep: text(),
    projectId: uuid().references(() => project.id, { onDelete: 'set null' }),
    cycleId: uuid().references(() => cycle.id, { onDelete: 'set null' }),
    parentId: uuid().references((): AnyPgColumn => issue.id, { onDelete: 'set null' }),
    dueOn: date({ mode: 'string' }),
    finishedAt: moment(),
    sortedAt: moment(),
    creatorId: text().references(() => user.id, { onDelete: 'set null' }),
    importedFrom: text(),
    isOnRoadmap: boolean().default(false).notNull(),
    roadmapTitle: text(),
    roadmapText: text(),
    createdAt: moment().defaultNow().notNull(),
    updatedAt: moment().defaultNow().notNull(),
    deletedAt: moment(),
    deleterId: text().references(() => user.id, { onDelete: 'set null' }),
  },
  (table) => [
    unique().on(table.teamId, table.number),
    index().on(table.holderId),
    index().on(table.passerId),
    index().on(table.projectId),
    index().on(table.cycleId),
    index().on(table.parentId),
    index().on(table.teamId, table.importedFrom),
  ],
)

export const label = pgTable(
  'label',
  {
    id: uuid().primaryKey().defaultRandom(),
    organizationId: text()
      .notNull()
      .references(() => organization.id, { onDelete: 'cascade' }),
    name: text().notNull(),
    color: projectColor().notNull(),
    createdAt: moment().defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('label_one_name_per_workspace').on(table.organizationId, sql`lower(${table.name})`),
  ],
)

export const savedView = pgTable(
  'saved_view',
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    teamId: uuid()
      .notNull()
      .references(() => team.id, { onDelete: 'cascade' }),
    name: text().notNull(),
    filters: jsonb().$type<ViewFilters>().notNull(),
    createdAt: moment().defaultNow().notNull(),
  },
  (table) => [index().on(table.userId)],
)

export const issueTemplate = pgTable(
  'issue_template',
  {
    id: uuid().primaryKey().defaultRandom(),
    teamId: uuid()
      .notNull()
      .references(() => team.id, { onDelete: 'cascade' }),
    name: text().notNull(),
    issue: jsonb().$type<TemplateIssue>().notNull(),
    createdAt: moment().defaultNow().notNull(),
    updatedAt: moment().defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('issue_template_one_name_per_team').on(table.teamId, sql`lower(${table.name})`),
  ],
)

export const issueLabel = pgTable(
  'issue_label',
  {
    issueId: uuid()
      .notNull()
      .references(() => issue.id, { onDelete: 'cascade' }),
    labelId: uuid()
      .notNull()
      .references(() => label.id, { onDelete: 'cascade' }),
  },
  (table) => [primaryKey({ columns: [table.issueId, table.labelId] }), index().on(table.labelId)],
)

export const issueWait = pgTable(
  'issue_wait',
  {
    issueId: uuid()
      .notNull()
      .references(() => issue.id, { onDelete: 'cascade' }),
    waitsOnId: uuid()
      .notNull()
      .references(() => issue.id, { onDelete: 'cascade' }),
  },
  (table) => [
    primaryKey({ columns: [table.issueId, table.waitsOnId] }),
    index().on(table.waitsOnId),
  ],
)

export const issueRepeat = pgTable(
  'issue_repeat',
  {
    issueId: uuid()
      .primaryKey()
      .references(() => issue.id, { onDelete: 'cascade' }),
    every: text().$type<RepeatRhythm>().notNull(),
    startsOn: date({ mode: 'string' }).notNull(),
    nextOn: date({ mode: 'string' }).notNull(),
    daysEarly: integer().default(0).notNull(),
    timeZone: text().notNull(),
    appearsAt: moment().notNull(),
    holderId: text().references(() => user.id, { onDelete: 'set null' }),
    ownerId: text()
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
  },
  (table) => [index().on(table.appearsAt), index().on(table.ownerId), index().on(table.holderId)],
)

export const issueFile = pgTable(
  'issue_file',
  {
    id: uuid().primaryKey().defaultRandom(),
    issueId: uuid().references(() => issue.id, { onDelete: 'set null' }),
    name: text().notNull(),
    type: text().notNull(),
    size: bigint({ mode: 'number' }).notNull(),
    uploaderId: text().references(() => user.id, { onDelete: 'set null' }),
    createdAt: moment().defaultNow().notNull(),
    storedAt: moment(),
    deletedAt: moment(),
  },
  (table) => [index().on(table.issueId)],
)

export const issueSuggestion = pgTable('issue_suggestion', {
  issueId: uuid()
    .primaryKey()
    .references(() => issue.id, { onDelete: 'cascade' }),
  actorId: text().references(() => user.id, { onDelete: 'cascade' }),
  through: text(),
  choice: jsonb().$type<SortChoice>().notNull(),
  reason: text().notNull(),
  createdAt: moment().defaultNow().notNull(),
})

export const event = pgTable(
  'event',
  {
    id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
    organizationId: text()
      .notNull()
      .references(() => organization.id, { onDelete: 'cascade' }),
    teamId: uuid().references(() => team.id, { onDelete: 'cascade' }),
    projectId: uuid().references(() => project.id, { onDelete: 'cascade' }),
    issueId: uuid().references(() => issue.id, { onDelete: 'cascade' }),
    actorId: text().references(() => user.id, { onDelete: 'set null' }),
    through: text(),
    kind: text().notNull(),
    detail: jsonb().$type<Record<string, unknown>>().default({}).notNull(),
    createdAt: moment().defaultNow().notNull(),
  },
  (table) => [index().on(table.issueId, table.id), index().on(table.organizationId, table.id)],
)

export const mention = pgTable(
  'mention',
  {
    commentId: bigint({ mode: 'number' })
      .notNull()
      .references(() => event.id, { onDelete: 'cascade' }),
    userId: text()
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    toldAt: moment(),
    doneAt: moment(),
  },
  (table) => [primaryKey({ columns: [table.commentId, table.userId] }), index().on(table.userId)],
)

export const commentReaction = pgTable(
  'comment_reaction',
  {
    commentId: bigint({ mode: 'number' })
      .notNull()
      .references(() => event.id, { onDelete: 'cascade' }),
    userId: text()
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    name: text().$type<ReactionName>().notNull(),
    createdAt: moment().defaultNow().notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.commentId, table.userId, table.name] }),
    index().on(table.userId),
  ],
)
