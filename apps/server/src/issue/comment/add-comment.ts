// A phone with a bad connection may send a comment twice, so the key it made for it is kept with it.
import { and, type Database, eq, event, issue, sql, type Transaction } from '@tracker/database'
import { requireIssue } from '../../account/access.ts'
import { recordEvent } from '../../live/record-event.ts'
import { answerMentions, saveMentions } from '../mention/save-mentions.ts'

async function findSent(transaction: Transaction, actorId: string, issueId: string, key: string) {
  await transaction.select({ id: issue.id }).from(issue).where(eq(issue.id, issueId)).for('update')
  const [sent] = await transaction
    .select({ id: event.id })
    .from(event)
    .where(
      and(
        eq(event.issueId, issueId),
        eq(event.actorId, actorId),
        eq(event.kind, 'commented'),
        sql`${event.detail}->>'key' = ${key}`,
      ),
    )
  return sent?.id
}

export function addComment(
  database: Database | Transaction,
  actorId: string,
  issueId: string,
  text: string,
  key?: string,
) {
  return database.transaction(async (transaction) => {
    const { team } = await requireIssue(transaction, issueId, actorId)
    const sent = key && (await findSent(transaction, actorId, issueId, key))
    if (sent) return sent
    const commentId = await recordEvent(transaction, {
      organizationId: team.organizationId,
      teamId: team.id,
      issueId,
      actorId,
      kind: 'commented',
      detail: key ? { text, key } : { text },
    })
    await answerMentions(transaction, issueId, actorId)
    await saveMentions(transaction, { commentId, actorId, text }, team)
    return commentId
  })
}
