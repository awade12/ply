import { and, document, eq, inArray, type Transaction } from '@tracker/database'
import { HTTPException } from 'hono/http-exception'

export const refuseBoards = () =>
  new HTTPException(422, { message: 'Boards stay in Notes and can’t go into a project' })

export async function requireNoBoards(transaction: Transaction, documentIds: string[]) {
  const [board] = await transaction
    .select({ id: document.id })
    .from(document)
    .where(and(inArray(document.id, documentIds), eq(document.isBoard, true)))
    .limit(1)
  if (board) throw refuseBoards()
}
