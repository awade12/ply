// Only undoes an answer while nobody has touched the issue since.
import type { UndoSortInput } from '@tracker/contract'
import { type Database, eq, issue } from '@tracker/database'
import { HTTPException } from 'hono/http-exception'
import { requireIssue } from '../account/access.ts'
import { passIssue } from '../issue/change/pass-issue.ts'
import { updateIssue } from '../issue/change/update-issue.ts'

export function undoSort(
  database: Database,
  actorId: string,
  issueId: string,
  { savedAt, status, sortedAt }: UndoSortInput,
) {
  return database.transaction(async (transaction) => {
    await requireIssue(transaction, issueId, actorId)
    const [locked] = await transaction
      .select({ holderId: issue.holderId, updatedAt: issue.updatedAt })
      .from(issue)
      .where(eq(issue.id, issueId))
      .for('update')
    if (locked?.updatedAt.toISOString() !== savedAt) {
      throw new HTTPException(409, {
        message: 'This issue has changed since, so it stays as it is',
      })
    }
    if (locked.holderId) await passIssue(transaction, actorId, issueId, { holderId: null })
    await updateIssue(transaction, actorId, issueId, { status, cycleId: null })
    await transaction
      .update(issue)
      .set({ sortedAt: sortedAt ? new Date(sortedAt) : null })
      .where(eq(issue.id, issueId))
  })
}
