import { refuse } from '../../place/find-by-name.ts'
import { makeShape, type ThingKind, writeLabel, writeText } from '../make-shape.ts'
import type { BoardColor, Shape } from '../shape.ts'
import { arrangeThings, findStart } from './arrange-things.ts'
import { followArrows } from './change-things.ts'
import { connect } from './connect.ts'

export type NewThing = {
  name?: string
  kind: ThingKind
  text?: string
  color?: BoardColor
  x?: number
  y?: number
  width?: number
  height?: number
  from?: string
  to?: string
}

type Shapes = Map<string, Shape>

function sizeThing({ kind, text = '', color, width, height }: NewThing) {
  const one = makeShape(kind, color)
  if (kind === 'arrow') return one
  if (kind === 'text') {
    if (!text.trim()) throw refuse('A text needs words')
    return writeText(one, text)
  }
  const sized = { ...one, width: width ?? one.width, height: height ?? one.height }
  return text ? { ...sized, height: writeLabel(sized, text).holder.height } : sized
}

function save(shapes: Shapes, one: Shape, text?: string) {
  if (!text || one.type === 'text') {
    shapes.set(one.id, one)
    return
  }
  const { holder, label } = writeLabel(one, text)
  shapes.set(holder.id, holder)
  shapes.set(label.id, label)
}

function bind(shapes: Shapes, id: string, arrow: string) {
  const one = shapes.get(id)
  if (!one) return
  const boundElements = [...(one.boundElements ?? []), { id: arrow, type: 'arrow' }]
  shapes.set(id, { ...one, boundElements })
}

export function addThings(shapes: Shapes, things: NewThing[]) {
  const names = new Map<string, string>()
  const made = things.map((thing) => {
    const one = sizeThing(thing)
    if (thing.name && names.has(thing.name)) throw refuse(`Two things are named ${thing.name}`)
    if (thing.name) names.set(thing.name, one.id)
    return { thing, one }
  })
  const find = (name?: string) => {
    if (!name) throw refuse('An arrow needs from and to')
    const id = names.get(name) ?? name
    const isKnown = shapes.has(id) || made.some(({ one }) => one.id === id)
    if (!isKnown) throw refuse(`Nothing on this board is called ${name}`)
    return id
  }
  const arrows = made
    .filter(({ thing }) => thing.kind === 'arrow')
    .map((arrow) => ({ ...arrow, from: find(arrow.thing.from), to: find(arrow.thing.to) }))
  const solid = made.filter(({ thing }) => thing.kind !== 'arrow')
  const loose = solid.filter(({ thing }) => thing.x === undefined || thing.y === undefined)
  const placed = solid
    .filter((one) => !loose.includes(one))
    .map(({ thing, one }) => ({ ...one, x: thing.x ?? 0, y: thing.y ?? 0 }))
  const start = findStart([...shapes.values(), ...placed])
  const spots = arrangeThings(
    loose.map(({ one }) => one),
    arrows,
    start,
  )

  for (const { thing, one } of solid) {
    const { x = 0, y = 0 } = spots.get(one.id) ?? thing
    save(shapes, { ...one, x, y }, thing.text)
  }
  for (const { thing, one, from, to } of arrows) {
    const [first, last] = [shapes.get(from), shapes.get(to)]
    if (!first || !last || from === to || [first, last].some(({ type }) => type === 'arrow')) {
      throw refuse('An arrow goes from one thing to another')
    }
    save(shapes, { ...one, ...connect(first, last, shapes.values()) }, thing.text)
    bind(shapes, from, one.id)
    bind(shapes, to, one.id)
  }
  for (const { from } of arrows) followArrows(shapes, from)
  return made.map(({ thing, one }) => ({ name: thing.name, id: one.id }))
}
