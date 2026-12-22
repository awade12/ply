import { and, type Database, desc, document, eq, gt } from '@tracker/database'
import { notFound, requireProject } from '../../account/access.ts'
import { findPurgeTime } from '../../deleted/purge-deleted.ts'
import { recordEvent } from '../../live/record-event.ts'

export function listDeletedDocuments(database: Database, projectId: string) {
  return database
    .select({
      id: document.id,
      title: document.title,
      kind: document.kind,
      deletedAt: document.deletedAt,
      deleterId: document.deleterId,
    })
    .from(document)
    .where(and(eq(document.projectId, projectId), gt(document.deletedAt, findPurgeTime())))
    .orderBy(desc(document.deletedAt))
}

export function restoreDocument(database: Database, actorId: string, documentId: string) {
  return database.transaction(async (transaction) => {
    const [found] = await transaction
      .select({ projectId: document.projectId })
      .from(document)
      .where(and(eq(document.id, documentId), gt(document.deletedAt, findPurgeTime())))
    if (!found) throw notFound()
    const { organizationId, id: projectId } = await requireProject(
      transaction,
      found.projectId,
      actorId,
    )
    await transaction
      .update(document)
      .set({ deletedAt: null, deleterId: null })
      .where(eq(document.id, documentId))
    const place = { organizationId, projectId, actorId }
    await recordEvent(transaction, { ...place, kind: 'document-restored', detail: { documentId } })
  })
}
