// Notes aren't a tool of Excalidraw's, so they use its "custom" tool.
export const toolIcons = {
  selection: 'M3.5 2.5L12.5 7.2L8.6 8.6L7 12.5Z',
  hand: 'M5 8V4.2A1 1 0 0 1 7 4.2V3.2A1 1 0 0 1 9 3.2V4.2A1 1 0 0 1 11 4.2V6A1 1 0 0 1 13 6V9.5A4 4 0 0 1 9 13.5H8.2A4 4 0 0 1 4.9 11.8L2.9 8.9A1 1 0 0 1 4.5 7.6Z',
  note: 'M3.5 2.5H12.5A1 1 0 0 1 13.5 3.5V9L9 13.5H3.5A1 1 0 0 1 2.5 12.5V3.5A1 1 0 0 1 3.5 2.5ZM13.5 9H10A1 1 0 0 0 9 10V13.5',
  shape: 'M2.5 2.5H9.5V6M2.5 2.5V9.5H6M10 6.5A3.5 3.5 0 1 1 10 13.5A3.5 3.5 0 0 1 10 6.5Z',
  arrow: 'M3 13L13 3M6.5 3H13V9.5',
  freedraw: 'M10.5 2.8L13.2 5.5L5.7 13L2.5 13.5L3 10.3ZM9 4.3L11.7 7',
  text: 'M3 4.5V3H13V4.5M8 3V13M6.3 13H9.7',
  image:
    'M3.5 2.5H12.5A1 1 0 0 1 13.5 3.5V12.5A1 1 0 0 1 12.5 13.5H3.5A1 1 0 0 1 2.5 12.5V3.5A1 1 0 0 1 3.5 2.5ZM2.5 11L6 7.5L11.5 13.5M10.2 5.4V5.5',
  eraser:
    'M6 13L2.8 9.8A1 1 0 0 1 2.8 8.4L8.4 2.8A1 1 0 0 1 9.8 2.8L13.2 6.2A1 1 0 0 1 13.2 7.6L7.8 13H13M5.5 5.7L10.3 10.5',
  rectangle:
    'M4 3.5H12A1 1 0 0 1 13 4.5V11.5A1 1 0 0 1 12 12.5H4A1 1 0 0 1 3 11.5V4.5A1 1 0 0 1 4 3.5Z',
  frame: 'M5 2.5V13.5M11 2.5V13.5M2.5 5H13.5M2.5 11H13.5',
  line: 'M3 13L13 3',
  ellipse: 'M8 2.75A5.25 5.25 0 1 0 8 13.25A5.25 5.25 0 0 0 8 2.75Z',
  diamond: 'M8 2.25L13.75 8L8 13.75L2.25 8Z',
  lock: 'M4.5 7H11.5A1 1 0 0 1 12.5 8V12.5A1 1 0 0 1 11.5 13.5H4.5A1 1 0 0 1 3.5 12.5V8A1 1 0 0 1 4.5 7ZM5.25 7V5.25A2.75 2.75 0 0 1 10.75 5.25V7',
  undo: 'M6 3.5L3 6.5L6 9.5M3 6.5H9.5A3.25 3.25 0 0 1 9.5 13H6.5',
}

export const shapes = [
  { tool: 'rectangle', name: 'Box' },
  { tool: 'ellipse', name: 'Circle' },
  { tool: 'diamond', name: 'Diamond' },
] as const

const frame = { tool: 'frame', name: 'Frame, to keep things together' } as const

const connectors = [
  { tool: 'arrow', name: 'Arrow' },
  { tool: 'line', name: 'Line' },
] as const

export type ShapeTool = (typeof shapes)[number]['tool']

export type Tool =
  | 'selection'
  | 'hand'
  | 'note'
  | ShapeTool
  | 'frame'
  | 'arrow'
  | 'line'
  | 'freedraw'
  | 'text'
  | 'image'
  | 'eraser'

export const isShape = (tool: string): tool is ShapeTool =>
  shapes.some((shape) => shape.tool === tool)

export function listVariants(tool: string) {
  if (isShape(tool) || tool === 'frame') return [...shapes, frame]
  return connectors.some((one) => one.tool === tool) ? connectors : []
}

type ToolChoice = {
  tool: Tool
  icon: keyof typeof toolIcons
  name: string
  key: string
  isOnPhone?: true
}

export const toolChoices: ToolChoice[] = [
  { tool: 'selection', icon: 'selection', name: 'Select', key: 'V' },
  { tool: 'hand', icon: 'hand', name: 'Move around', key: 'H', isOnPhone: true },
  { tool: 'note', icon: 'note', name: 'Sticky note', key: 'N', isOnPhone: true },
  { tool: 'rectangle', icon: 'shape', name: 'Shape', key: 'R' },
  { tool: 'arrow', icon: 'arrow', name: 'Arrow', key: 'A' },
  { tool: 'freedraw', icon: 'freedraw', name: 'Draw', key: 'P', isOnPhone: true },
  { tool: 'text', icon: 'text', name: 'Text', key: 'T' },
  { tool: 'image', icon: 'image', name: 'Picture', key: '9' },
  { tool: 'eraser', icon: 'eraser', name: 'Rub out', key: 'E' },
]
