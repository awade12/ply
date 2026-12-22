import type { Database, Transaction } from '@tracker/database'
import { requireIssue } from '../../account/access.ts'
import { recordEvent } from '../../live/record-event.ts'
import { answerMentions, saveMentions } from '../mention/save-mentions.ts'

export function addComment(
  database: Database | Transaction,
  actorId: string,
  issueId: string,
  text: string,
) {
  return database.transaction(async (transaction) => {
    const { team } = await requireIssue(transaction, issueId, actorId)
    const commentId = await recordEvent(transaction, {
      organizationId: team.organizationId,
      teamId: team.id,
      issueId,
      actorId,
      kind: 'commented',
      detail: { text },
    })
    await answerMentions(transaction, issueId, actorId)
    await saveMentions(transaction, { commentId, actorId, text }, team.organizationId)
    return commentId
  })
}
