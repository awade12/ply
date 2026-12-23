// A board is a note you draw on. Its shapes are kept the way Excalidraw writes them.
// Shapes that load other websites are left out, so opening a board never contacts anyone.
// A turn lasts this long after the last change.
import { z } from 'zod'

export const turnSeconds = 60

const maxBoardLength = 2_000_000

const boardShapes = [
  'rectangle',
  'diamond',
  'ellipse',
  'arrow',
  'line',
  'freedraw',
  'text',
  'image',
  'frame',
] as const

export const boardContent = z
  .object({
    type: z.literal('board'),
    elements: z.array(
      z.looseObject({
        id: z.string(),
        type: z.enum(boardShapes),
        text: z.string().optional(),
        name: z.string().nullish(),
      }),
    ),
  })
  .refine((content) => JSON.stringify(content).length <= maxBoardLength, 'This board is too full')

export type BoardContent = z.infer<typeof boardContent>

export const emptyBoard: BoardContent = { type: 'board', elements: [] }

export const listBoardWords = (content: unknown) => {
  const { data } = boardContent.safeParse(content)
  return (data?.elements ?? []).flatMap(({ text, name }) =>
    [text, name].flatMap((words) => words?.trim() || []),
  )
}
