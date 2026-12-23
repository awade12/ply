// The server can't measure letters, so widths are estimated a little wide and words never run over an edge.
// Excalidraw measures them for real once someone changes the text.
import type { Shape } from '../shape.ts'

const letterWidth = 10.8
export const lineHeight = 25
export const padding = 5

type Room = Pick<Shape, 'type' | 'width'>

const readFit = ({ type }: Pick<Shape, 'type'>) =>
  type === 'ellipse' ? Math.SQRT1_2 : type === 'diamond' ? 0.5 : 1

function breakLine(line: string, room: number) {
  const words = line.split(' ').flatMap((word) => {
    const pieces = word.match(new RegExp(`.{1,${room}}`, 'gu'))
    return pieces ?? ['']
  })
  const lines: string[] = []
  let current = words[0] ?? ''
  for (const word of words.slice(1)) {
    if (current.length + 1 + word.length <= room) current += ` ${word}`
    else {
      lines.push(current)
      current = word
    }
  }
  return [...lines, current]
}

export function wrapText(text: string, box?: Room) {
  const inside = box ? box.width * readFit(box) - padding * 2 : Number.POSITIVE_INFINITY
  const room = Math.max(1, Math.min(1000, Math.floor(inside / letterWidth)))
  const lines = text.split('\n').flatMap((line) => (box ? breakLine(line, room) : [line]))
  return {
    text: lines.join('\n'),
    width: Math.ceil(Math.max(...lines.map(({ length }) => length), 1) * letterWidth),
    height: lines.length * lineHeight,
  }
}

export const findHeight = (box: Room, textHeight: number) =>
  Math.ceil((textHeight + padding * 2) / readFit(box))
