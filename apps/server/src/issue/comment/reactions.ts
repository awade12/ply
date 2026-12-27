import type { ReactionName } from '@tracker/contract'
import {
  and,
  asc,
  commentReaction,
  type Database,
  eq,
  event,
  inArray,
  type Transaction,
} from '@tracker/database'
import { notFound, requireIssue } from '../../account/access.ts'
import { announceChange } from '../../live/record-event.ts'
import { isShown } from './deleted-comments.ts'

type Reaction = { commentId: number; name: ReactionName; isOn: boolean; issueId?: string }
type Shown = { name: ReactionName; personIds: string[] }

export function changeReaction(
  database: Database | Transaction,
  userId: string,
  { commentId, name, isOn, issueId }: Reaction,
) {
  return database.transaction(async (transaction) => {
    const [found] = await transaction
      .select({ issueId: event.issueId })
      .from(event)
      .where(and(eq(event.id, commentId), eq(event.kind, 'commented'), isShown))
    if (!found?.issueId || (issueId && found.issueId !== issueId)) throw notFound()
    const { team } = await requireIssue(transaction, found.issueId, userId)

    if (isOn) {
      const row = { commentId, userId, name }
      await transaction.insert(commentReaction).values(row).onConflictDoNothing()
    } else {
      const isMine = and(
        eq(commentReaction.commentId, commentId),
        eq(commentReaction.userId, userId),
        eq(commentReaction.name, name),
      )
      await transaction.delete(commentReaction).where(isMine)
    }
    await announceChange(transaction, {
      organizationId: team.organizationId,
      teamId: team.id,
      issueId: found.issueId,
      kind: 'commented',
    })
  })
}

export async function listReactions(reader: Database | Transaction, commentIds: number[]) {
  const byComment = new Map<number, Shown[]>()
  if (commentIds.length === 0) return byComment
  const rows = await reader
    .select()
    .from(commentReaction)
    .where(inArray(commentReaction.commentId, commentIds))
    .orderBy(asc(commentReaction.createdAt), asc(commentReaction.userId))
  for (const { commentId, name, userId } of rows) {
    const shown = byComment.get(commentId) ?? []
    byComment.set(commentId, shown)
    const same = shown.find((one) => one.name === name)
    if (same) same.personIds.push(userId)
    else shown.push({ name, personIds: [userId] })
  }
  return byComment
}
