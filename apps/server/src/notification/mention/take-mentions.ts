// Marks mentions as told in the same step that finds them, so nobody hears about one twice, even after an edit.
import {
  agent,
  and,
  type Database,
  eq,
  event,
  inArray,
  isNull,
  issue,
  member,
  mention,
  notificationChoice,
  organization,
  sql,
  team,
  user,
} from '@tracker/database'
import { isTeamSeen } from '../../account/limit/team-limit.ts'
import { isShown } from '../../issue/comment/deleted-comments.ts'

export function takeMentions(database: Database, issueIds: string[]) {
  return database.transaction(async (transaction) => {
    const comments = transaction
      .select({ id: event.id })
      .from(event)
      .where(and(inArray(event.issueId, issueIds), isShown))
    const taken = await transaction
      .update(mention)
      .set({ toldAt: new Date() })
      .where(
        and(inArray(mention.commentId, comments), isNull(mention.toldAt), isNull(mention.doneAt)),
      )
      .returning({ commentId: mention.commentId, userId: mention.userId })
    if (taken.length === 0) return []

    const actor = transaction.select({ id: user.id, name: user.name }).from(user).as('actor')
    const rows = await transaction
      .select({
        commentId: event.id,
        text: sql<string>`${event.detail} ->> 'text'`,
        actorName: actor.name,
        number: issue.number,
        title: issue.title,
        code: team.code,
        slug: organization.slug,
        userId: user.id,
        email: user.email,
        byEmail: notificationChoice.byEmail,
      })
      .from(mention)
      .innerJoin(event, eq(event.id, mention.commentId))
      .innerJoin(issue, eq(issue.id, event.issueId))
      .innerJoin(team, eq(team.id, issue.teamId))
      .innerJoin(organization, eq(organization.id, team.organizationId))
      .innerJoin(user, eq(user.id, mention.userId))
      .innerJoin(
        member,
        and(eq(member.userId, user.id), eq(member.organizationId, organization.id)),
      )
      .leftJoin(actor, eq(actor.id, event.actorId))
      .leftJoin(agent, eq(agent.userId, user.id))
      .leftJoin(notificationChoice, eq(notificationChoice.userId, user.id))
      .where(
        and(
          inArray(
            mention.commentId,
            taken.map(({ commentId }) => commentId),
          ),
          isNull(issue.deletedAt),
          isNull(agent.userId),
          isTeamSeen(user.id),
        ),
      )
    return rows.filter((row) =>
      taken.some(({ commentId, userId }) => commentId === row.commentId && userId === row.userId),
    )
  })
}

export type Mention = Awaited<ReturnType<typeof takeMentions>>[number]
