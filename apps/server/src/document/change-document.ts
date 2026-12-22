import type { ArrangeDocumentInput, createDocumentInput } from '@tracker/contract'
import { type Database, document, eq, type Transaction } from '@tracker/database'
import type { z } from 'zod'
import { notFound, requireDocument } from '../account/access.ts'
import { announceChange, recordEvent } from '../live/record-event.ts'
import { type ChosenPlace, readEventPlace, requirePlace } from './document-place.ts'
import { bringImages } from './image/bring-images.ts'

const emptyContent = { type: 'doc', content: [{ type: 'paragraph' }] }

export function createDocument(
  database: Database | Transaction,
  actorId: string,
  chosen: ChosenPlace,
  input: z.output<typeof createDocumentInput>,
) {
  return database.transaction(async (transaction) => {
    const place = await requirePlace(transaction, chosen, actorId)
    const [created] = await transaction
      .insert(document)
      .values({ ...input, ...place, content: emptyContent, creatorId: actorId, editorId: actorId })
      .returning({ id: document.id })
    if (!created) throw new Error('The doc was not saved')
    const detail = { documentId: created.id }
    const shared = { ...readEventPlace(place), actorId }
    await recordEvent(transaction, { ...shared, kind: 'document-created', detail })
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
    const { document: found } = await requireDocument(transaction, documentId, actorId)
    if (Object.keys(input).length === 0) return
    const { organizationId, projectId: from } = found
    const { projectId = from } = input
    if (projectId !== from) {
      const chosen = projectId ? { projectId } : { organizationId }
      const place = await requirePlace(transaction, chosen, actorId)
      if (place.organizationId !== organizationId) throw notFound()
      if (from) await bringImages(transaction, documentId, from)
    }
    await transaction.update(document).set(input).where(eq(document.id, documentId))
    await announceChange(transaction, {
      ...readEventPlace({ organizationId, projectId }),
      kind: 'document-edited',
    })
  })
}

export function deleteDocument(database: Database, actorId: string, documentId: string) {
  return database.transaction(async (transaction) => {
    const { document: found } = await requireDocument(transaction, documentId, actorId)
    await transaction
      .update(document)
      .set({ deletedAt: new Date(), deleterId: actorId })
      .where(eq(document.id, documentId))
    await recordEvent(transaction, {
      ...readEventPlace(found),
      actorId,
      kind: 'document-deleted',
      detail: { title: found.title },
    })
  })
}
