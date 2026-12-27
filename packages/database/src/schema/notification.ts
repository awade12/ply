import { boolean, date, index, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core'
import { user } from './account/sign-in.ts'

const userId = () =>
  text()
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' })

export const pushDevice = pgTable(
  'push_device',
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: userId(),
    endpoint: text().notNull().unique(),
    publicKey: text().notNull(),
    secret: text().notNull(),
    createdAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index().on(table.userId)],
)

export const notificationChoice = pgTable('notification_choice', {
  userId: userId().primaryKey(),
  byEmail: boolean().default(true).notNull(),
  forDueDates: boolean().default(true).notNull(),
  timeZone: text(),
  remindedOn: date({ mode: 'string' }),
})
