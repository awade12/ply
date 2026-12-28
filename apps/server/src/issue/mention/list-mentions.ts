import {
  and,
  asc,
  type Database,
  eq,
  event,
  isNull,
  issue,
  mention,
  sql,
  team,
} from '@tracker/database'
import { isTeamSeen } from '../../account/limit/team-limit.ts'
import { isShown } from '../comment/deleted-comments.ts'

export const listMentions = (database: Database, organizationId: string, userId: string) =>
  database
    .select({
      commentId: event.id,
      actorId: event.actorId,
      text: sql<string>`${event.detail} ->> 'text'`,
      createdAt: event.createdAt,
      teamId: team.id,
      teamCode: team.code,
      number: issue.number,
      title: issue.title,
    })
    .from(mention)
    .innerJoin(event, eq(event.id, mention.commentId))
    .innerJoin(issue, eq(issue.id, event.issueId))
    .innerJoin(team, eq(team.id, issue.teamId))
    .where(
      and(
        eq(mention.userId, userId),
        isNull(mention.doneAt),
        eq(team.organizationId, organizationId),
        isTeamSeen(userId),
        isNull(issue.deletedAt),
        isShown,
      ),
    )
    .orderBy(asc(event.id))
