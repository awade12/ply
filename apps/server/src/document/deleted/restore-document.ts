// Pages deleted together share the moment they were deleted, so only the one at the top is listed and brought back.
import {
  alias,
  and,
  type Database,
  desc,
  document,
  eq,
  gt,
  inArray,
  isNull,
  type Transaction,
} from '@tracker/database'
import { notFound } from '../../account/access.ts'
import { findPurgeTime } from '../../deleted/purge-deleted.ts'
import { recordEvent } from '../../live/record-event.ts'
import { type DocumentPlace, isInPlace, readEventPlace, requirePlace } from '../document-place.ts'
import { placePage } from '../tree/place-page.ts'
import { listBeside, lockTree } from '../tree/read-tree.ts'

export function listDeletedDocuments(database: Database, place: DocumentPlace) {
  const parent = alias(document, 'parent')
  return database
    .select({
      id: document.id,
      title: document.title,
      kind: document.kind,
      icon: document.icon,
      deletedAt: document.deletedAt,
      deleterId: document.deleterId,
    })
    .from(document)
    .leftJoin(
      parent,
      and(eq(parent.id, document.parentId), eq(parent.deletedAt, document.deletedAt)),
    )
    .where(and(isInPlace(place), gt(document.deletedAt, findPurgeTime()), isNull(parent.id)))
    .orderBy(desc(document.deletedAt))
}

type DeletedPage = Pick<
  typeof document.$inferSelect,
  'id' | 'organizationId' | 'parentId' | 'position' | 'deletedAt'
>

async function listDeletedInside(transaction: Transaction, { id, deletedAt }: DeletedPage) {
  if (!deletedAt) return []
  const together = await transaction
    .select({ id: document.id, parentId: document.parentId })
    .from(document)
    .where(eq(document.deletedAt, deletedAt))
  const inside = [id]
  for (const holder of inside) {
    inside.push(
      ...together
        .filter(({ id: each, parentId }) => parentId === holder && !inside.includes(each))
        .map((page) => page.id),
    )
  }
  return inside
}

async function returnToTree(transaction: Transaction, page: DeletedPage) {
  const { id, organizationId, parentId, position } = page
  const [parent] = parentId
    ? await transaction
        .select({ id: document.id })
        .from(document)
        .where(
          and(eq(document.id, parentId), isNull(document.projectId), isNull(document.deletedAt)),
        )
    : []
  const home = parent?.id ?? null
  const beside = await listBeside(transaction, organizationId, home, id)
  const next = home === parentId ? beside.find((each) => each.position >= position) : undefined
  await placePage(transaction, page, { parentId: home, beforeId: next?.id })
}

export function restoreDocument(database: Database, actorId: string, documentId: string) {
  return database.transaction(async (transaction) => {
    const [found] = await transaction
      .select()
      .from(document)
      .where(and(eq(document.id, documentId), gt(document.deletedAt, findPurgeTime())))
    if (!found) throw notFound()
    const { organizationId, projectId } = found
    await requirePlace(transaction, projectId ? { projectId } : { organizationId }, actorId)
    await lockTree(transaction, organizationId)
    await transaction
      .update(document)
      .set({ deletedAt: null, deleterId: null })
      .where(inArray(document.id, await listDeletedInside(transaction, found)))
    if (!projectId) await returnToTree(transaction, found)
    const shared = { ...readEventPlace(found), actorId }
    await recordEvent(transaction, { ...shared, kind: 'document-restored', detail: { documentId } })
  })
}
