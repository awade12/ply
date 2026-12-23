import { z } from 'zod'
import { drawOnBoard, startBoard } from '../../board/draw-board.ts'
import { thingKinds } from '../../board/make-shape.ts'
import { type BoardColor, boardColors } from '../../board/shape.ts'
import { answer, changes, type ToolKit } from '../tool-kit.ts'
import { docId } from './doc-tools.ts'

const maxThings = 200
const colors = Object.keys(boardColors) as [BoardColor, ...BoardColor[]]
const place = z.number().min(-100_000).max(100_000).optional()
const side = z.number().min(40).max(4000).optional()
const words = z.string().max(2000)
const id = z.string().min(1).max(200)

const look = {
  color: z.enum(colors).optional().describe('Notes are yellow and the rest is white by default'),
  x: place,
  y: place,
  width: side,
  height: side,
}

const newThing = z.object({
  kind: z.enum(thingKinds),
  text: words.optional(),
  name: id.optional().describe('A short name you choose, so an arrow can point to it'),
  from: id
    .optional()
    .describe('For an arrow: the name of a new thing, or the id of one on the board'),
  to: id.optional().describe('For an arrow: where it points, named the same way'),
  ...look,
})

const advice =
  'Use notes for ideas, and boxes, circles, diamonds and arrows for how something works. Keep the words short. Leave x and y out and Ply finds a free spot and follows the arrows from left to right. To group things, place them yourself: a note is 160 by 160, a box is 180 by 90, x goes right and y goes down. Leave 40 between things in a group and 120 between groups.'

export function addBoardTools({ server, database, actor, loadPlace }: ToolKit) {
  server.registerTool(
    'create_board',
    {
      title: 'Start a new board',
      description: `Add a board to Notes for drawing and sticky notes. ${advice}`,
      inputSchema: z.object({
        title: z.string().trim().min(1).max(200),
        inside: docId.optional().describe('The note to put it in'),
        add: z.array(newThing).max(maxThings).default([]),
      }),
      annotations: changes,
    },
    ({ title, inside, add }) =>
      answer(async () => {
        const created = await startBoard(database, actor, { title, parentId: inside, add })
        const { home } = await loadPlace()
        return { ...created, link: `${home}/notes?doc=${created.doc}` }
      }),
  )

  server.registerTool(
    'draw_on_board',
    {
      title: 'Draw on a board',
      description: `Add, change, move or remove things on a board. Read it with read_doc first and pass its version. One person draws at a time, so this fails while someone else is drawing. Then tell the person instead of trying again and again. Only remove what you were asked to remove. Arrows follow the things they connect and go away with them. Older versions are kept. ${advice}`,
      inputSchema: z.object({
        doc: docId,
        version: z.number().int().positive(),
        add: z.array(newThing).max(maxThings).optional(),
        change: z
          .array(z.object({ id, text: words.optional(), ...look }))
          .max(maxThings)
          .optional(),
        remove: z.array(id).max(maxThings).optional(),
      }),
      annotations: changes,
    },
    ({ doc, ...drawing }) => answer(() => drawOnBoard(database, actor, doc, drawing)),
  )
}
