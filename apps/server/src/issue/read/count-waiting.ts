import {
  and,
  type Database,
  eq,
  isNotNull,
  isNull,
  issue,
  ne,
  not,
  sql,
  team,
} from '@tracker/database'
import { isWaiting } from '../wait/waits-on.ts'

export function countWaiting(database: Database, organizationId: string) {
  return database
    .select({
      holderId: issue.holderId,
      issueCount: sql<number>`count(*)::int`,
      oldest: sql<
        string | null
      >`to_char(min(${issue.heldSince}) at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS"Z"')`,
    })
    .from(issue)
    .innerJoin(team, eq(team.id, issue.teamId))
    .where(
      and(
        eq(team.organizationId, organizationId),
        ne(issue.status, 'done'),
        isNotNull(issue.holderId),
        isNull(issue.deletedAt),
        not(isWaiting),
      ),
    )
    .groupBy(issue.holderId)
}
