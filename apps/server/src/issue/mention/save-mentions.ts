// A mention asks for an answer without passing the move. It stays open until the person comments or says they've got it.
import { findMentionedIds } from '@tracker/contract'
import {
  and,
  type Database,
  eq,
  event,
  inArray,
  isNull,
  member,
  mention,
  ne,
  not,
  type Transaction,
} from '@tracker/database'
import { notFound, requireIssue } from '../../account/access.ts'
import { canSeeTeam } from '../../account/limit/team-limit.ts'

type Comment = { commentId: number; actorId: string; text: string }

export async function saveMentions(
  transaction: Transaction,
  { commentId, actorId, text }: Comment,
  home: { id: string; organizationId: string },
) {
  const mentionedIds = findMentionedIds(text)
  await transaction
    .delete(mention)
    .where(and(eq(mention.commentId, commentId), not(inArray(mention.userId, mentionedIds))))
  if (mentionedIds.length === 0) return
  const mentioned = await transaction
    .select({ userId: member.userId, teamIds: member.teamIds })
    .from(member)
    .where(
      and(
        eq(member.organizationId, home.organizationId),
        inArray(member.userId, mentionedIds),
        ne(member.userId, actorId),
      ),
    )
  const people = mentioned.filter(({ teamIds }) => canSeeTeam(teamIds, home.id))
  if (people.length === 0) return
  await transaction
    .insert(mention)
    .values(people.map(({ userId }) => ({ commentId, userId })))
    .onConflictDoNothing()
}

export async function answerMentions(transaction: Transaction, issueId: string, userId: string) {
  const comments = transaction
    .select({ id: event.id })
    .from(event)
    .where(and(eq(event.issueId, issueId), eq(event.kind, 'commented')))
  await transaction
    .update(mention)
    .set({ doneAt: new Date() })
    .where(
      and(eq(mention.userId, userId), isNull(mention.doneAt), inArray(mention.commentId, comments)),
    )
}

export async function markMentionDone(database: Database, userId: string, commentId: number) {
  const isMine = and(eq(mention.commentId, commentId), eq(mention.userId, userId))
  const [found] = await database
    .select({ issueId: event.issueId })
    .from(mention)
    .innerJoin(event, eq(event.id, mention.commentId))
    .where(isMine)
  if (!found?.issueId) throw notFound()
  await requireIssue(database, found.issueId, userId)
  await database.update(mention).set({ doneAt: new Date() }).where(isMine)
}
