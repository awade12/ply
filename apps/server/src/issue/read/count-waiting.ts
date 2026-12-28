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
import { isTeamSeen, type Viewer } from '../../account/limit/team-limit.ts'
import { isWaiting } from '../wait/waits-on.ts'

export function countWaiting(database: Database, { id, organizationId }: Viewer) {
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
        isTeamSeen(id),
        ne(issue.status, 'done'),
        isNotNull(issue.holderId),
        isNull(issue.deletedAt),
        not(isWaiting),
      ),
    )
    .groupBy(issue.holderId)
}
