import { and, type Database, eq, event } from '@tracker/database'
import { notFound, requireIssue } from '../../account/access.ts'
import { announceChange } from '../../live/record-event.ts'
import { saveMentions } from '../mention/save-mentions.ts'

type Detail = typeof event.$inferSelect.detail

function changeOwnComment(
  database: Database,
  actorId: string,
  commentId: number,
  change: (detail: Detail) => Detail,
) {
  return database.transaction(async (transaction) => {
    const [found] = await transaction
      .select()
      .from(event)
      .where(and(eq(event.id, commentId), eq(event.kind, 'commented'), eq(event.actorId, actorId)))
      .for('update')
    if (!found?.issueId) throw notFound()
    const { team } = await requireIssue(transaction, found.issueId, actorId)
    const detail = change(found.detail)
    await transaction.update(event).set({ detail }).where(eq(event.id, commentId))
    if (detail.text !== found.detail.text) {
      const text = String(detail.text)
      await saveMentions(transaction, { commentId, actorId, text }, team.organizationId)
    }
    await announceChange(transaction, {
      organizationId: team.organizationId,
      teamId: team.id,
      issueId: found.issueId,
      kind: 'commented',
    })
  })
}

export function editComment(database: Database, actorId: string, commentId: number, text: string) {
  return changeOwnComment(database, actorId, commentId, (detail) => {
    if (detail.deletedAt) throw notFound()
    return text === detail.text ? detail : { text, editedAt: new Date().toISOString() }
  })
}

export function deleteComment(database: Database, actorId: string, commentId: number) {
  return changeOwnComment(database, actorId, commentId, (detail) => ({
    ...detail,
    deletedAt: detail.deletedAt ?? new Date().toISOString(),
  }))
}

export function restoreComment(database: Database, actorId: string, commentId: number) {
  return changeOwnComment(database, actorId, commentId, ({ deletedAt: _, ...detail }) => detail)
}
