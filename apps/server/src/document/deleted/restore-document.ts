import { and, type Database, desc, document, eq, gt } from '@tracker/database'
import { notFound } from '../../account/access.ts'
import { findPurgeTime } from '../../deleted/purge-deleted.ts'
import { recordEvent } from '../../live/record-event.ts'
import { type DocumentPlace, isInPlace, readEventPlace, requirePlace } from '../document-place.ts'

export function listDeletedDocuments(database: Database, place: DocumentPlace) {
  return database
    .select({
      id: document.id,
      title: document.title,
      kind: document.kind,
      deletedAt: document.deletedAt,
      deleterId: document.deleterId,
    })
    .from(document)
    .where(and(isInPlace(place), gt(document.deletedAt, findPurgeTime())))
    .orderBy(desc(document.deletedAt))
}

export function restoreDocument(database: Database, actorId: string, documentId: string) {
  return database.transaction(async (transaction) => {
    const [found] = await transaction
      .select({ organizationId: document.organizationId, projectId: document.projectId })
      .from(document)
      .where(and(eq(document.id, documentId), gt(document.deletedAt, findPurgeTime())))
    if (!found) throw notFound()
    const { organizationId, projectId } = found
    await requirePlace(transaction, projectId ? { projectId } : { organizationId }, actorId)
    await transaction
      .update(document)
      .set({ deletedAt: null, deleterId: null })
      .where(eq(document.id, documentId))
    const shared = { ...readEventPlace(found), actorId }
    await recordEvent(transaction, { ...shared, kind: 'document-restored', detail: { documentId } })
  })
}
