// An issue that just became someone's move is left out, because they heard about it a moment ago.
import { moveDays } from '@tracker/contract'
import {
  agent,
  and,
  asc,
  type Database,
  eq,
  gte,
  isNull,
  issue,
  lte,
  member,
  ne,
  not,
  organization,
  sql,
  team,
  user,
} from '@tracker/database'
import { isTeamSeen } from '../../account/limit/team-limit.ts'
import { isWaiting } from '../../issue/wait/waits-on.ts'

const freshMilliseconds = 3 * 3_600_000

export async function loadDue(database: Database, userId: string, today: string, now: Date) {
  const freshSince = new Date(now.getTime() - freshMilliseconds).toISOString()
  const rows = await database
    .select({
      issueId: issue.id,
      number: issue.number,
      title: issue.title,
      days: sql<number>`${issue.dueOn} - ${today}::date`,
      code: team.code,
      slug: organization.slug,
      email: user.email,
    })
    .from(issue)
    .innerJoin(team, eq(team.id, issue.teamId))
    .innerJoin(organization, eq(organization.id, team.organizationId))
    .innerJoin(user, eq(user.id, issue.holderId))
    .innerJoin(member, and(eq(member.userId, user.id), eq(member.organizationId, organization.id)))
    .leftJoin(agent, eq(agent.userId, user.id))
    .where(
      and(
        eq(issue.holderId, userId),
        gte(issue.dueOn, moveDays(today, -1)),
        lte(issue.dueOn, moveDays(today, 1)),
        ne(issue.status, 'done'),
        isNull(issue.deletedAt),
        not(isWaiting),
        isNull(agent.userId),
        isTeamSeen(user.id),
        sql`coalesce(${issue.heldSince} < ${freshSince}::timestamptz, true)`,
      ),
    )
    .orderBy(asc(issue.dueOn), asc(issue.number))
  return [...Map.groupBy(rows, ({ slug }) => slug).values()]
}

export type DueIssue = Awaited<ReturnType<typeof loadDue>>[number][number]
