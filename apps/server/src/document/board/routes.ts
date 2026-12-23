import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'
import { z } from 'zod'
import { requireUser } from '../../account/session.ts'
import type { Services } from '../../services.ts'
import { askForTurn, passTurn, readTurn, requireBoard, takeTurn } from './turn.ts'

const turnPath = zValidator('param', z.object({ documentId: z.uuid() }))
const turnChange = zValidator(
  'param',
  z.object({ documentId: z.uuid(), change: z.enum(['take', 'ask', 'pass']) }),
)
const changes = { take: takeTurn, ask: askForTurn, pass: passTurn }

export function createTurnRoutes(services: Services) {
  const { database } = services
  return new Hono()
    .use(requireUser(services))
    .get('/documents/:documentId/turn', turnPath, async (context) => {
      const { documentId } = context.req.valid('param')
      await requireBoard(database, documentId, context.var.user.id)
      return context.json({ turn: await readTurn(database, documentId) })
    })
    .post('/documents/:documentId/turn/:change', turnChange, async (context) => {
      const { documentId, change } = context.req.valid('param')
      const userId = context.var.user.id
      const turn = await database.transaction(async (transaction) => {
        const board = await requireBoard(transaction, documentId, userId)
        await changes[change](transaction, board, userId)
        return readTurn(transaction, documentId)
      })
      return context.json({ turn })
    })
}
