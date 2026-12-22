// Deleted work is hidden at once and erased for good after some days, which leaves time to bring it back.
import { keepDeletedDays } from '@tracker/contract'
import { type Database, document, issue, lt, project } from '@tracker/database'

const dayMilliseconds = 86_400_000

export const findPurgeTime = () => new Date(Date.now() - keepDeletedDays * dayMilliseconds)

export async function purgeDeleted(database: Database) {
  const limit = findPurgeTime()
  await database.delete(document).where(lt(document.deletedAt, limit))
  await database.delete(issue).where(lt(issue.deletedAt, limit))
  await database.delete(project).where(lt(project.deletedAt, limit))
}
