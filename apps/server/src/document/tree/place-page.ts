// Every change of place locks the workspace's tree first, so two moves at once can't put pages inside each other.
import { and, document, eq, isNull, type Transaction } from '@tracker/database'
import { HTTPException } from 'hono/http-exception'
import { notFound } from '../../account/access.ts'
import { listBeside, listInside } from './read-tree.ts'

type Page = { id: string; organizationId: string }
type PagePlace = { parentId: string | null; beforeId?: string | null }

export const refusePages = () =>
  new HTTPException(422, { message: 'Only notes for the whole workspace can hold pages' })

async function requireParent(transaction: Transaction, page: Page, parentId: string) {
  const [parent] = await transaction
    .select({ id: document.id })
    .from(document)
    .where(
      and(
        eq(document.id, parentId),
        eq(document.organizationId, page.organizationId),
        isNull(document.projectId),
        isNull(document.deletedAt),
      ),
    )
  if (!parent) throw notFound()
  if (parentId === page.id || (await listInside(transaction, page.id)).includes(parentId)) {
    throw new HTTPException(422, { message: 'A page can’t go inside itself' })
  }
}

export async function placePage(
  transaction: Transaction,
  page: Page,
  { parentId, beforeId }: PagePlace,
) {
  if (parentId) await requireParent(transaction, page, parentId)
  const beside = await listBeside(transaction, page.organizationId, parentId, page.id)
  const found = beside.findIndex(({ id }) => id === beforeId)
  if (beforeId && found < 0) {
    throw new HTTPException(422, { message: 'The page to put it before is in another place' })
  }
  const index = beforeId ? found : beside.length
  const order = beside.toSpliced(index, 0, { id: page.id, position: -1 })
  await transaction.update(document).set({ parentId }).where(eq(document.id, page.id))
  for (const [position, { id, position: before }] of order.entries()) {
    if (position === before) continue
    await transaction.update(document).set({ position }).where(eq(document.id, id))
  }
}
