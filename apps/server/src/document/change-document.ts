import type { ArrangeDocumentInput, createDocumentInput } from '@tracker/contract'
import { type Database, document, eq, type Transaction } from '@tracker/database'
import type { z } from 'zod'
import { requireDocument, requireProject } from '../account/access.ts'
import { announceChange, recordEvent } from '../live/record-event.ts'

const emptyContent = { type: 'doc', content: [{ type: 'paragraph' }] }

export function createDocument(
  database: Database | Transaction,
  actorId: string,
  projectId: string,
  input: z.output<typeof createDocumentInput>,
) {
  return database.transaction(async (transaction) => {
    const { organizationId } = await requireProject(transaction, projectId, actorId)
    const [created] = await transaction
      .insert(document)
      .values({ ...input, projectId, content: emptyContent, creatorId: actorId, editorId: actorId })
      .returning({ id: document.id })
    if (!created) throw new Error('The doc was not saved')
    const detail = { documentId: created.id }
    const place = { organizationId, projectId, actorId }
    await recordEvent(transaction, { ...place, kind: 'document-created', detail })
    return created
  })
}

export function arrangeDocument(
  database: Database,
  actorId: string,
  documentId: string,
  input: ArrangeDocumentInput,
) {
  return database.transaction(async (transaction) => {
    const { project } = await requireDocument(transaction, documentId, actorId)
    if (Object.keys(input).length === 0) return
    await transaction.update(document).set(input).where(eq(document.id, documentId))
    const { organizationId, id: projectId } = project
    await announceChange(transaction, { organizationId, projectId, kind: 'document-edited' })
  })
}

export function deleteDocument(database: Database, actorId: string, documentId: string) {
  return database.transaction(async (transaction) => {
    const { document: found, project } = await requireDocument(transaction, documentId, actorId)
    await transaction
      .update(document)
      .set({ deletedAt: new Date(), deleterId: actorId })
      .where(eq(document.id, documentId))
    await recordEvent(transaction, {
      organizationId: project.organizationId,
      projectId: project.id,
      actorId,
      kind: 'document-deleted',
      detail: { title: found.title },
    })
  })
}
