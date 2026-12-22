// Descriptions save while people type. Saves that follow each other count as one edit in the history.
import { desc, eq, event, type Transaction } from '@tracker/database'
import { appName } from '../../live/record-event.ts'

const pauseMilliseconds = 10 * 60 * 1000

export async function findOngoingEdit(transaction: Transaction, issueId: string, actorId: string) {
  const [latest] = await transaction
    .select()
    .from(event)
    .where(eq(event.issueId, issueId))
    .orderBy(desc(event.id))
    .limit(1)
  if (latest?.kind !== 'issue-edited' || latest.actorId !== actorId) return null
  const isSameApp = latest.through === (appName.getStore() ?? null)
  const isRecent = Date.now() - latest.createdAt.getTime() < pauseMilliseconds
  const isWriting = isSameApp && isRecent && String(latest.detail.fields) === 'description'
  return isWriting ? latest.id : null
}
