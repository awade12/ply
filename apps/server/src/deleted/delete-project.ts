// Its issues stay in their team and keep the link, so restoring the project gathers them again.
import { and, type Database, eq, gt, project } from '@tracker/database'
import { notFound, requireMember, requireProject } from '../account/access.ts'
import { isProjectSeen } from '../account/limit/team-limit.ts'
import { recordEvent } from '../live/record-event.ts'
import { findPurgeTime } from './purge-deleted.ts'

export function deleteProject(database: Database, actorId: string, projectId: string) {
  return database.transaction(async (transaction) => {
    const { organizationId } = await requireProject(transaction, projectId, actorId)
    await transaction
      .update(project)
      .set({ deletedAt: new Date(), deleterId: actorId })
      .where(eq(project.id, projectId))
    await recordEvent(transaction, { organizationId, projectId, actorId, kind: 'project-deleted' })
  })
}

export function restoreProject(database: Database, actorId: string, projectId: string) {
  return database.transaction(async (transaction) => {
    const [found] = await transaction
      .select({ organizationId: project.organizationId })
      .from(project)
      .where(
        and(
          eq(project.id, projectId),
          gt(project.deletedAt, findPurgeTime()),
          isProjectSeen(actorId),
        ),
      )
    if (!found) throw notFound()
    const { organizationId } = found
    await requireMember(transaction, organizationId, actorId)
    await transaction
      .update(project)
      .set({ deletedAt: null, deleterId: null })
      .where(eq(project.id, projectId))
    await recordEvent(transaction, { organizationId, projectId, actorId, kind: 'project-restored' })
  })
}
