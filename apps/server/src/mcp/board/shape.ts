// The parts of Excalidraw's shapes that Ply reads and changes. Everything else is kept as it was.
import { z } from 'zod'

const size = z.number().catch(0)
const binding = z.looseObject({ elementId: z.string() }).nullish().catch(null)

export const shape = z.looseObject({
  id: z.string(),
  type: z.string(),
  x: size,
  y: size,
  width: size,
  height: size,
  version: z.number().catch(1),
  text: z.string().optional(),
  originalText: z.string().optional(),
  containerId: z.string().nullish(),
  frameId: z.string().nullish(),
  name: z.string().nullish(),
  strokeColor: z.string().optional(),
  backgroundColor: z.string().optional(),
  customData: z
    .looseObject({ isNote: z.boolean().optional(), issueId: z.uuid().optional().catch(undefined) })
    .nullish()
    .catch(null),
  points: z.array(z.array(z.number())).optional(),
  startBinding: binding,
  endBinding: binding,
  boundElements: z
    .array(z.looseObject({ id: z.string(), type: z.string() }))
    .nullish()
    .catch(null),
  fileId: z.string().nullish(),
})

export type Shape = z.infer<typeof shape>

export const boardColors = {
  white: '#f0f1f3',
  yellow: '#f5ce74',
  pink: '#f59bb9',
  aqua: '#8adbd2',
  violet: '#b9a5f0',
  blue: '#5b9be0',
} as const

export type BoardColor = keyof typeof boardColors

export const noteInk = '#1b1c1f'

export const isNote = ({ customData }: Shape) => customData?.isNote === true

export const readIssueId = ({ customData }: Shape) => customData?.issueId

export const findLabel = (shapes: Iterable<Shape>, id: string) =>
  [...shapes].find((one) => one.type === 'text' && one.containerId === id)
