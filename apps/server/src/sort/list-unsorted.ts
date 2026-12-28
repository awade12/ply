// Work that has started comes first, then the newest. A suggestion from before the last answer no longer counts.
import { sortAgainMonths } from '@tracker/contract'
import {
  and,
  type Database,
  desc,
  eq,
  inArray,
  isNull,
  issue,
  issueSuggestion,
  lt,
  ne,
  or,
  sql,
  type Transaction,
  team,
} from '@tracker/database'
import { isTeamSeen, type Viewer } from '../account/limit/team-limit.ts'
import { selectIssues } from '../issue/read/select-issues.ts'

const maxIssues = 1000

export const isUnsorted = and(
  ne(issue.status, 'done'),
  isNull(issue.holderId),
  isNull(issue.cycleId),
  isNull(issue.deletedAt),
  or(
    isNull(issue.sortedAt),
    lt(issue.sortedAt, sql`now() - make_interval(months => ${sortAgainMonths})`),
  ),
)

const startedFirst = desc(sql`array_position(
  array['backlog', 'todo', 'in-progress', 'in-review'], ${issue.status}::text
)`)

export async function listUnsorted(
  reader: Database | Transaction,
  viewerId: string,
  teamId: string,
) {
  const issues = await selectIssues(reader, viewerId, and(eq(issue.teamId, teamId), isUnsorted))
    .orderBy(startedFirst, desc(issue.createdAt), desc(issue.number))
    .limit(maxIssues)
  if (issues.length === 0) return []
  const suggestions = await reader
    .select()
    .from(issueSuggestion)
    .where(
      inArray(
        issueSuggestion.issueId,
        issues.map(({ id }) => id),
      ),
    )
  const byIssue = new Map(suggestions.map((suggestion) => [suggestion.issueId, suggestion]))
  return issues.map((unsorted) => {
    const found = byIssue.get(unsorted.id)
    const isFresh = found && (!unsorted.sortedAt || found.createdAt > unsorted.sortedAt)
    return { ...unsorted, suggestion: isFresh ? found : null }
  })
}

export function countUnsorted(database: Database, { id, organizationId }: Viewer) {
  return database
    .select({ teamId: issue.teamId, count: sql<number>`count(*)::int` })
    .from(issue)
    .innerJoin(team, eq(team.id, issue.teamId))
    .where(and(eq(team.organizationId, organizationId), isTeamSeen(id), team.hasSort, isUnsorted))
    .groupBy(issue.teamId)
}
