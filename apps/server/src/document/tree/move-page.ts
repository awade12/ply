// A page that changes place brings the pages inside it. Projects list their docs flat, so there they stand on their own.
import type { ArrangeDocumentInput } from '@tracker/contract'
import { and, document, eq, image, inArray, isNull, type Transaction } from '@tracker/database'
import { notFound } from '../../account/access.ts'
import { requireNoBoards } from '../board/refuse-boards.ts'
import { requirePlace } from '../document-place.ts'
import { bringImages } from '../image/bring-images.ts'
import { pickIcon } from './pick-icon.ts'
import { placePage, refusePages } from './place-page.ts'
import { listInside, lockTree } from './read-tree.ts'

type Page = Pick<
  typeof document.$inferSelect,
  'id' | 'organizationId' | 'projectId' | 'parentId' | 'icon'
>
type NewPlace = Pick<ArrangeDocumentInput, 'projectId' | 'parentId' | 'beforeId'>

export async function movePage(
  transaction: Transaction,
  actorId: string,
  page: Page,
  { projectId = page.projectId, parentId, beforeId }: NewPlace,
) {
  const { id, organizationId } = page
  const isLeaving = projectId !== page.projectId
  const isPlaced = parentId !== undefined || beforeId !== undefined
  if (!isLeaving && !isPlaced) return
  if (projectId && isPlaced) throw refusePages()
  await lockTree(transaction, organizationId)

  if (isLeaving) {
    const chosen = projectId ? { projectId } : { organizationId }
    const place = await requirePlace(transaction, chosen, actorId)
    if (place.organizationId !== organizationId) throw notFound()
    const moved = [id, ...(await listInside(transaction, id))]
    if (projectId) await requireNoBoards(transaction, moved)
    if (page.projectId) await bringImages(transaction, id, page.projectId)
    await transaction
      .update(document)
      .set({ projectId, parentId: null })
      .where(inArray(document.id, moved))
  }
  if (projectId) return
  if (isLeaving && !page.icon) {
    const icon = await pickIcon(transaction, organizationId)
    await transaction.update(document).set({ icon }).where(eq(document.id, id))
  }
  const kept = isLeaving ? null : page.parentId
  await placePage(transaction, page, {
    parentId: parentId === undefined ? kept : parentId,
    beforeId,
  })
}

export async function requireCover(transaction: Transaction, documentId: string, imageId: string) {
  const [found] = await transaction
    .select({ id: image.id })
    .from(image)
    .where(and(eq(image.id, imageId), eq(image.documentId, documentId), isNull(image.projectId)))
  if (!found) throw notFound()
}
