// One person draws on a board at a time. Saving takes the turn, and it ends by itself a while after the last change.
import { turnSeconds } from '@tracker/contract'
import {
  and,
  boardTurn,
  type Database,
  type document,
  eq,
  gt,
  isNull,
  lte,
  ne,
  or,
  sql,
  type Transaction,
} from '@tracker/database'
import { HTTPException } from 'hono/http-exception'
import { requireDocument } from '../../account/access.ts'
import { announceChange } from '../../live/record-event.ts'
import { readEventPlace } from '../document-place.ts'

type Board = Pick<typeof document.$inferSelect, 'id' | 'organizationId' | 'projectId'>

const lockedStatus = 423
const now = sql`now()`
const nextEnd = sql`now() + make_interval(secs => ${turnSeconds})`

export async function requireBoard(
  reader: Database | Transaction,
  documentId: string,
  userId: string,
) {
  const { document: found } = await requireDocument(reader, documentId, userId)
  if (!found.isBoard) throw new HTTPException(422, { message: 'Only boards have turns' })
  return found
}

export async function readTurn(reader: Database | Transaction, documentId: string) {
  const [turn] = await reader
    .select({
      holderId: boardTurn.holderId,
      askerId: boardTurn.askerId,
      secondsLeft: sql<number>`extract(epoch from ${boardTurn.endsAt} - now())::float`,
    })
    .from(boardTurn)
    .where(and(eq(boardTurn.documentId, documentId), gt(boardTurn.endsAt, now)))
  return turn ?? null
}

const announceTurn = (transaction: Transaction, board: Board) =>
  announceChange(transaction, { ...readEventPlace(board), kind: 'board-turn' })

export async function takeTurn(transaction: Transaction, board: Board, actorId: string) {
  const before = await readTurn(transaction, board.id)
  const [taken] = await transaction
    .insert(boardTurn)
    .values({ documentId: board.id, holderId: actorId, endsAt: nextEnd })
    .onConflictDoUpdate({
      target: boardTurn.documentId,
      set: {
        holderId: actorId,
        endsAt: nextEnd,
        askerId: sql`case when ${boardTurn.holderId} = ${actorId} then ${boardTurn.askerId} end`,
      },
      setWhere: or(eq(boardTurn.holderId, actorId), lte(boardTurn.endsAt, now)),
    })
    .returning({ holderId: boardTurn.holderId })
  if (!taken) throw new HTTPException(lockedStatus, { message: 'It’s someone else’s turn to draw' })
  if (before?.holderId !== actorId) await announceTurn(transaction, board)
}

export async function askForTurn(transaction: Transaction, board: Board, actorId: string) {
  const [asked] = await transaction
    .update(boardTurn)
    .set({ askerId: actorId })
    .where(
      and(
        eq(boardTurn.documentId, board.id),
        gt(boardTurn.endsAt, now),
        ne(boardTurn.holderId, actorId),
        isNull(boardTurn.askerId),
      ),
    )
    .returning({ askerId: boardTurn.askerId })
  if (asked) await announceTurn(transaction, board)
}

export async function passTurn(transaction: Transaction, board: Board, actorId: string) {
  const isMine = and(eq(boardTurn.documentId, board.id), eq(boardTurn.holderId, actorId))
  const [turn] = await transaction.select().from(boardTurn).where(isMine).for('update')
  if (!turn) return
  if (turn.askerId) {
    await transaction
      .update(boardTurn)
      .set({ holderId: turn.askerId, askerId: null, endsAt: nextEnd })
      .where(isMine)
  } else {
    await transaction.delete(boardTurn).where(isMine)
  }
  await announceTurn(transaction, board)
}
