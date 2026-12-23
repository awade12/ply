// Erases what was removed a day ago, never finished arriving, or belonged to an issue that is gone for good.
// The bytes go first. If that fails the row is still there, and the next run tries again.
import { and, eq, isNull, issueFile, lt, or } from '@tracker/database'
import type { Services } from '../services.ts'

const dayMilliseconds = 86_400_000

export const findUndoTime = () => new Date(Date.now() - dayMilliseconds)

export async function purgeFiles({ database, storage }: Pick<Services, 'database' | 'storage'>) {
  if (!storage) return
  const limit = findUndoTime()
  const isUnfinished = and(isNull(issueFile.storedAt), lt(issueFile.createdAt, limit))
  const isGone = or(isNull(issueFile.issueId), lt(issueFile.deletedAt, limit), isUnfinished)
  const gone = await database.select({ id: issueFile.id }).from(issueFile).where(isGone)
  for (const { id } of gone) {
    await storage.remove(id)
    await database.delete(issueFile).where(eq(issueFile.id, id))
  }
}
