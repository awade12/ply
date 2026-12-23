// Deleting a page deletes the pages inside it at the same moment, which is how restoring finds them again.
import {
  type ArrangeDocumentInput,
  boardIcon,
  type createDocumentInput,
  emptyBoard,
} from '@tracker/contract'
import { type Database, document, eq, inArray, type Transaction } from '@tracker/database'
import type { z } from 'zod'
import { requireDocument } from '../account/access.ts'
import { announceChange, recordEvent } from '../live/record-event.ts'
import { refuseBoards } from './board/refuse-boards.ts'
import { type ChosenPlace, readEventPlace, requirePlace } from './document-place.ts'
import { movePage, requireCover } from './tree/move-page.ts'
import { pickIcon } from './tree/pick-icon.ts'
import { placePage, refusePages } from './tree/place-page.ts'
import { listInside, lockTree } from './tree/read-tree.ts'

const emptyContent = { type: 'doc', content: [{ type: 'paragraph' }] }

export function createDocument(
  database: Database | Transaction,
  actorId: string,
  chosen: ChosenPlace,
  { parentId = null, icon: chosenIcon, ...input }: z.output<typeof createDocumentInput>,
) {
  return database.transaction(async (transaction) => {
    const place = await requirePlace(transaction, chosen, actorId)
    const { organizationId } = place
    const isPage = !place.projectId
    if (!isPage && parentId) throw refusePages()
    if (!isPage && input.isBoard) throw refuseBoards()
    if (isPage) await lockTree(transaction, organizationId)
    const firstIcon = input.isBoard
      ? boardIcon
      : isPage && (await pickIcon(transaction, organizationId))
    const icon = chosenIcon === undefined ? firstIcon || null : chosenIcon
    const [created] = await transaction
      .insert(document)
      .values({
        ...input,
        ...place,
        icon,
        content: input.isBoard ? emptyBoard : emptyContent,
        creatorId: actorId,
        editorId: actorId,
      })
      .returning({ id: document.id })
    if (!created) throw new Error('The doc was not saved')
    if (isPage) await placePage(transaction, { id: created.id, organizationId }, { parentId })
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
  { projectId, parentId, beforeId, ...looks }: ArrangeDocumentInput,
) {
  return database.transaction(async (transaction) => {
    const { document: found } = await requireDocument(transaction, documentId, actorId)
    await movePage(transaction, actorId, found, { projectId, parentId, beforeId })
    if (looks.coverImageId) await requireCover(transaction, documentId, looks.coverImageId)
    if (Object.values(looks).some((look) => look !== undefined)) {
      await transaction.update(document).set(looks).where(eq(document.id, documentId))
    }
    const { organizationId, projectId: from } = found
    await announceChange(transaction, {
      ...readEventPlace({ organizationId, projectId: projectId === undefined ? from : projectId }),
      kind: 'document-edited',
    })
  })
}

export function deleteDocument(database: Database, actorId: string, documentId: string) {
  return database.transaction(async (transaction) => {
    const { document: found } = await requireDocument(transaction, documentId, actorId)
    await lockTree(transaction, found.organizationId)
    const deleted = [documentId, ...(await listInside(transaction, documentId))]
    await transaction
      .update(document)
      .set({ deletedAt: new Date(), deleterId: actorId })
      .where(inArray(document.id, deleted))
    await recordEvent(transaction, {
      ...readEventPlace(found),
      actorId,
      kind: 'document-deleted',
      detail: { title: found.title },
    })
  })
}
