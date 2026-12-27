// Arrows follow the things they connect, and go away with them.
import { refuse } from '../../place/find-by-name.ts'
import { mark, writeLabel, writeText } from '../make-shape.ts'
import {
  type BoardColor,
  boardColors,
  findLabel,
  isNote,
  readIssueId,
  type Shape,
} from '../shape.ts'
import { connect } from './connect.ts'

export type ThingChange = {
  id: string
  text?: string
  color?: BoardColor
  x?: number
  y?: number
  width?: number
  height?: number
}

type Shapes = Map<string, Shape>

const holders = ['rectangle', 'ellipse', 'diamond', 'arrow']

const requireThing = (shapes: Shapes, id: string) => {
  const found = shapes.get(id)
  if (!found) throw refuse(`Nothing on this board has the id ${id}. Read it again`)
  return found
}

const touch = (one: Shape): Shape => ({ ...one, version: one.version + 1, ...mark() })

const listArrows = (shapes: Shapes, id: string) =>
  [...shapes.values()].filter(({ startBinding, endBinding }) =>
    [startBinding?.elementId, endBinding?.elementId].includes(id),
  )

function saveWithLabel(shapes: Shapes, one: Shape, text?: string) {
  const label = findLabel(shapes.values(), one.id)
  const words = text ?? label?.originalText ?? label?.text
  if (label && words === '') {
    shapes.delete(label.id)
    const boundElements = one.boundElements?.filter(({ id }) => id !== label.id)
    shapes.set(one.id, touch({ ...one, boundElements }))
    return
  }
  if (!words) {
    shapes.set(one.id, touch(one))
    return
  }
  const written = writeLabel(one, words, label)
  shapes.set(one.id, touch(written.holder))
  shapes.set(written.label.id, touch(written.label))
}

export function followArrows(shapes: Shapes, id: string) {
  for (const arrow of listArrows(shapes, id)) {
    const from = shapes.get(arrow.startBinding?.elementId ?? '')
    const to = shapes.get(arrow.endBinding?.elementId ?? '')
    if (from && to) saveWithLabel(shapes, { ...arrow, ...connect(from, to, shapes.values()) })
  }
}

function moveInside(shapes: Shapes, frame: Shape, next: Shape) {
  const inside = [...shapes.values()].filter(({ frameId }) => frameId === frame.id)
  for (const one of inside) {
    const place = { x: one.x + next.x - frame.x, y: one.y + next.y - frame.y }
    shapes.set(one.id, touch({ ...one, ...place }))
  }
  for (const one of inside) if (one.type !== 'arrow') followArrows(shapes, one.id)
}

export function changeThing(shapes: Shapes, { id, text, color, ...place }: ThingChange) {
  const before = requireThing(shapes, id)
  const isPlaced = Object.values(place).some((value) => value !== undefined)
  if (before.type === 'arrow' && isPlaced) {
    throw refuse('Arrows follow what they connect. Move those things instead')
  }
  if (readIssueId(before) && (text !== undefined || color)) {
    throw refuse('This is an issue. Change it with update_issue')
  }
  const isResized = place.width !== undefined || place.height !== undefined
  if (isResized && ['line', 'freedraw', 'text', 'frame'].includes(before.type)) {
    throw refuse('Only notes, boxes, circles, diamonds and pictures can change size')
  }
  if (text !== undefined && ![...holders, 'text'].includes(before.type)) {
    throw refuse('Only notes, boxes, circles, diamonds, arrows and texts have words')
  }
  const field = isNote(before) ? 'backgroundColor' : 'strokeColor'
  const next: Shape = {
    ...before,
    x: place.x ?? before.x,
    y: place.y ?? before.y,
    width: place.width ?? before.width,
    height: place.height ?? before.height,
    ...(color && { [field]: boardColors[color] }),
  }
  if (before.type === 'text') {
    if (text === '') throw refuse('Remove a text instead of emptying it')
    shapes.set(id, touch(text === undefined ? next : writeText(next, text)))
  } else saveWithLabel(shapes, next, text)
  if (before.type === 'frame' && isPlaced) moveInside(shapes, before, next)
  if (isPlaced || text !== undefined) followArrows(shapes, id)
}

export function removeThing(shapes: Shapes, id: string) {
  requireThing(shapes, id)
  const gone = new Set([id, ...listArrows(shapes, id).map((arrow) => arrow.id)])
  for (const { id: other, containerId } of shapes.values()) {
    if (containerId && gone.has(containerId)) gone.add(other)
  }
  for (const other of gone) shapes.delete(other)
  for (const one of shapes.values()) {
    const boundElements = one.boundElements?.filter((bound) => !gone.has(bound.id))
    const frameId = gone.has(one.frameId ?? '') ? null : one.frameId
    const isCut = boundElements?.length !== one.boundElements?.length
    if (isCut || frameId !== one.frameId) {
      shapes.set(one.id, touch({ ...one, boundElements, frameId }))
    }
  }
}
