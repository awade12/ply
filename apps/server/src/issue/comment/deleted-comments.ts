// A deleted comment is hidden at once and erased about a day later, which leaves time to undo.
import { type Database, event, sql } from '@tracker/database'

export const isShown = sql`not (${event.detail} ? 'deletedAt')`

export async function purgeComments(database: Database) {
  await database
    .delete(event)
    .where(
      sql`${event.kind} = 'commented' and (${event.detail} ->> 'deletedAt')::timestamptz < now() - interval '1 day'`,
    )
}
