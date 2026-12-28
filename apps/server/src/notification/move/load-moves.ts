// Only what is still true counts: the issue is open and can start, and nothing newer made it someone's move.
// Someone taking an issue themselves is also a pass, so nobody hears about their own.
// An issue that repeats is the exception: it comes back by itself, so its owner hears about it too.
import {
  agent,
  alias,
  and,
  asc,
  type Database,
  eq,
  event,
  inArray,
  isNull,
  issue,
  member,
  ne,
  not,
  notificationChoice,
  or,
  organization,
  sql,
  team,
  user,
} from '@tracker/database'
import { isTeamSeen } from '../../account/limit/team-limit.ts'
import { isWaiting } from '../../issue/wait/waits-on.ts'

const later = alias(event, 'later')
const isLatest = sql`not exists (
  select 1 from ${event} as ${later}
  where ${later.issueId} = ${issue.id} and ${later.id} > ${event.id} and ${later.kind} in ('issue-passed', 'issue-freed')
)`
const isRepeat = sql<boolean>`coalesce((${event.detail} ->> 'isRepeat')::boolean, false)`
const receiverId = sql`case when ${event.kind} = 'issue-freed' then ${issue.holderId}
  else coalesce(${event.detail} ->> 'to', ${event.detail} ->> 'holderId') end`

export async function loadMoves(database: Database, eventIds: number[]) {
  const actor = database.select({ id: user.id, name: user.name }).from(user).as('actor')
  const rows = await database
    .select({
      issueId: issue.id,
      isFreed: sql<boolean>`${event.kind} = 'issue-freed'`,
      isRepeat,
      number: issue.number,
      title: issue.title,
      nextStep: issue.nextStep,
      code: team.code,
      slug: organization.slug,
      holderId: user.id,
      email: user.email,
      byEmail: notificationChoice.byEmail,
      actorName: actor.name,
    })
    .from(event)
    .innerJoin(issue, eq(issue.id, event.issueId))
    .innerJoin(team, eq(team.id, issue.teamId))
    .innerJoin(organization, eq(organization.id, team.organizationId))
    .innerJoin(user, eq(user.id, issue.holderId))
    .innerJoin(member, and(eq(member.userId, user.id), eq(member.organizationId, organization.id)))
    .innerJoin(actor, eq(actor.id, event.actorId))
    .leftJoin(agent, eq(agent.userId, user.id))
    .leftJoin(notificationChoice, eq(notificationChoice.userId, user.id))
    .where(
      and(
        inArray(event.id, eventIds),
        isLatest,
        eq(receiverId, issue.holderId),
        or(ne(event.actorId, user.id), isRepeat),
        ne(issue.status, 'done'),
        isNull(issue.deletedAt),
        not(isWaiting),
        isNull(agent.userId),
        isTeamSeen(user.id),
      ),
    )
    .orderBy(asc(event.id))

  const people = Map.groupBy(rows, ({ holderId, slug }) => `${holderId} ${slug}`)
  return [...people.values()]
}

export type Move = Awaited<ReturnType<typeof loadMoves>>[number][number]
