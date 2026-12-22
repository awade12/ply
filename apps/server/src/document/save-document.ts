// A save must name the version it started from, so nobody overwrites work they haven't seen.
import type { SaveDocumentInput } from '@tracker/contract'
import { and, type Database, document, eq, type Transaction } from '@tracker/database'
import { HTTPException } from 'hono/http-exception'
import { requireDocument } from '../account/access.ts'
import { announceChange } from '../live/record-event.ts'
import { keepVersion } from './history/keep-version.ts'

export function saveDocument(
  database: Database | Transaction,
  actorId: string,
  documentId: string,
  { title, content, version }: SaveDocumentInput,
) {
  return database.transaction(async (transaction) => {
    const { document: before, project } = await requireDocument(transaction, documentId, actorId)
    const [saved] = await transaction
      .update(document)
      .set({ title, content, version: version + 1, editorId: actorId, updatedAt: new Date() })
      .where(and(eq(document.id, documentId), eq(document.version, version)))
      .returning({ version: document.version })
    if (!saved) throw new HTTPException(409, { message: 'Someone else changed this doc' })

    await keepVersion(transaction, before, { title, content, editorId: actorId })
    const { organizationId, id: projectId } = project
    await announceChange(transaction, { organizationId, projectId, kind: 'document-edited' })
    return saved
  })
}
