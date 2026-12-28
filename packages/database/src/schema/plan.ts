import type { PageIcon } from '@tracker/contract'
import { sql } from 'drizzle-orm'
import {
  type AnyPgColumn,
  boolean,
  check,
  customType,
  date,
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
import { organization, team } from './workspace.ts'

const moment = () => timestamp({ withTimezone: true })
const bytes = customType<{ data: Uint8Array<ArrayBuffer> }>({ dataType: () => 'bytea' })
const personId = () => text().references(() => user.id, { onDelete: 'set null' })

export const projectStatus = pgEnum('project_status', ['planned', 'in-progress', 'done'])

export const projectColor = pgEnum('project_color', [
  'pink',
  'coral',
  'amber',
  'teal',
  'blue',
  'violet',
])

export const documentKind = pgEnum('document_kind', ['note', 'decision'])

export const project = pgTable(
  'project',
  {
    id: uuid().primaryKey().defaultRandom(),
    organizationId: text()
      .notNull()
      .references(() => organization.id, { onDelete: 'cascade' }),
    name: text().notNull(),
    summary: text().default('').notNull(),
    color: projectColor().default('pink').notNull(),
    status: projectStatus().default('planned').notNull(),
    leadId: personId(),
    creatorId: personId(),
    dueOn: date({ mode: 'string' }),
    createdAt: moment().defaultNow().notNull(),
    deletedAt: moment(),
    deleterId: personId(),
  },
  (table) => [index().on(table.organizationId)],
)

export const document = pgTable(
  'document',
  {
    id: uuid().primaryKey().defaultRandom(),
    organizationId: text()
      .notNull()
      .references(() => organization.id, { onDelete: 'cascade' }),
    projectId: uuid().references(() => project.id, { onDelete: 'cascade' }),
    title: text().default('').notNull(),
    content: jsonb().$type<Record<string, unknown>>().notNull(),
    kind: documentKind().default('note').notNull(),
    isBoard: boolean().default(false).notNull(),
    isPinned: boolean().default(false).notNull(),
    parentId: uuid().references((): AnyPgColumn => document.id, { onDelete: 'set null' }),
    position: integer().default(0).notNull(),
    icon: text().$type<PageIcon>(),
    hasCover: boolean().default(true).notNull(),
    coverImageId: uuid().references((): AnyPgColumn => image.id, { onDelete: 'set null' }),
    version: integer().default(1).notNull(),
    creatorId: personId(),
    editorId: personId(),
    createdAt: moment().defaultNow().notNull(),
    updatedAt: moment().defaultNow().notNull(),
    deletedAt: moment(),
    deleterId: personId(),
  },
  (table) => [
    index().on(table.projectId),
    index().on(table.organizationId),
    index().on(table.parentId),
  ],
)

export const boardTurn = pgTable('board_turn', {
  documentId: uuid()
    .primaryKey()
    .references(() => document.id, { onDelete: 'cascade' }),
  holderId: text()
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  endsAt: moment().notNull(),
  askerId: personId(),
})

export const documentVersion = pgTable(
  'document_version',
  {
    id: uuid().primaryKey().defaultRandom(),
    documentId: uuid()
      .notNull()
      .references(() => document.id, { onDelete: 'cascade' }),
    title: text().notNull(),
    content: jsonb().$type<Record<string, unknown>>().notNull(),
    editorId: personId(),
    startedAt: moment().notNull(),
    savedAt: moment().notNull(),
  },
  (table) => [index().on(table.documentId, table.savedAt)],
)

export const image = pgTable(
  'image',
  {
    id: uuid().primaryKey().defaultRandom(),
    projectId: uuid().references(() => project.id, { onDelete: 'cascade' }),
    teamId: uuid().references(() => team.id, { onDelete: 'cascade' }),
    documentId: uuid().references(() => document.id, { onDelete: 'cascade' }),
    organizationId: text()
      .unique()
      .references(() => organization.id, { onDelete: 'cascade' }),
    type: text({
      enum: ['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/avif'],
    }).notNull(),
    bytes: bytes().notNull(),
    uploaderId: personId(),
    createdAt: moment().defaultNow().notNull(),
  },
  (table) => [
    index().on(table.projectId),
    index().on(table.teamId),
    index().on(table.documentId),
    check(
      'image_one_place',
      sql`num_nonnulls(${table.projectId}, ${table.teamId}, ${table.documentId}, ${table.organizationId}) = 1`,
    ),
  ],
)

export const cycle = pgTable(
  'cycle',
  {
    id: uuid().primaryKey().defaultRandom(),
    teamId: uuid()
      .notNull()
      .references(() => team.id, { onDelete: 'cascade' }),
    number: integer().notNull(),
    startsOn: date({ mode: 'string' }).notNull(),
    endsOn: date({ mode: 'string' }).notNull(),
    finishedAt: moment(),
    issueCount: integer().default(0).notNull(),
    doneCount: integer().default(0).notNull(),
  },
  (table) => [
    unique().on(table.teamId, table.number),
    uniqueIndex('cycle_one_open_per_team').on(table.teamId).where(sql`${table.finishedAt} is null`),
  ],
)

export const weekSummary = pgTable(
  'week_summary',
  {
    teamId: uuid()
      .notNull()
      .references(() => team.id, { onDelete: 'cascade' }),
    week: date({ mode: 'string' }).notNull(),
    text: text().notNull(),
    actorId: personId(),
    through: text(),
    createdAt: moment().defaultNow().notNull(),
  },
  (table) => [primaryKey({ columns: [table.teamId, table.week] })],
)
