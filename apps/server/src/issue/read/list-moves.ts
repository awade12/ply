import { and, asc, type Database, eq, issue, ne, not, team } from '@tracker/database'
import { listMentions } from '../mention/list-mentions.ts'
import { isWaiting } from '../wait/waits-on.ts'
import { selectIssues } from './select-issues.ts'

export async function listMoves(database: Database, organizationId: string, userId: string) {
  const isOpenHere = and(eq(team.organizationId, organizationId), ne(issue.status, 'done'))
  const isYours = and(isOpenHere, eq(issue.holderId, userId))
  const longestFirst = asc(issue.heldSince)

  const [teams, yours, notYet, waiting, mentions] = await Promise.all([
    database
      .select({ id: team.id, teamCode: team.code, stuckAfterDays: team.stuckAfterDays })
      .from(team)
      .where(eq(team.organizationId, organizationId)),
    selectIssues(database, userId, and(isYours, not(isWaiting))).orderBy(longestFirst),
    selectIssues(database, userId, and(isYours, isWaiting)).orderBy(longestFirst),
    selectIssues(
      database,
      userId,
      and(isOpenHere, eq(issue.passerId, userId), ne(issue.holderId, userId)),
    ).orderBy(longestFirst),
    listMentions(database, organizationId, userId),
  ])
  const addTeam = (found: (typeof yours)[number]) => {
    const home = teams.find(({ id }) => id === found.teamId)
    return {
      issue: found,
      teamCode: home?.teamCode ?? '',
      stuckAfterDays: home?.stuckAfterDays ?? null,
    }
  }
  return {
    yours: yours.map(addTeam),
    notYet: notYet.map(addTeam),
    waiting: waiting.map(addTeam),
    mentions,
  }
}
