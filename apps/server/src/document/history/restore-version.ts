import { type Database, document, eq, sql } from '@tracker/database'
import { requireDocument } from '../../account/access.ts'
import { announceChange } from '../../live/record-event.ts'
import { keepVersion } from './keep-version.ts'
import { loadVersion } from './read-versions.ts'

export function restoreVersion(
  database: Database,
  actorId: string,
  documentId: string,
  versionId: string,
) {
  return database.transaction(async (transaction) => {
    await transaction
      .select({ id: document.id })
      .from(document)
      .where(eq(document.id, documentId))
      .for('update')
    const { document: before, project } = await requireDocument(transaction, documentId, actorId)
    const { title, content } = await loadVersion(transaction, documentId, versionId)
    const restored = { title, content, editorId: actorId }
    await transaction
      .update(document)
      .set({ ...restored, version: sql`${document.version} + 1`, updatedAt: new Date() })
      .where(eq(document.id, documentId))
    await keepVersion(transaction, before, restored, { isSeparate: true })
    const { organizationId, id: projectId } = project
    await announceChange(transaction, { organizationId, projectId, kind: 'document-edited' })
  })
}
