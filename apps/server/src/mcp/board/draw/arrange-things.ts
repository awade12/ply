// Finds a place for new things nobody placed. Connected ones follow their arrows from left to right, the rest form a grid.
// Arrows that lead back are left out of the order, so a loop doesn't push its first step to the end.
import type { Shape } from '../shape.ts'

export type Link = { from: string; to: string }
type Spot = { x: number; y: number }

const gap = 40
const arrowRoom = 140
const roomBelow = 80

const findSize = (shapes: Shape[], side: 'width' | 'height') =>
  Math.max(0, ...shapes.map((one) => one[side]))

export function findStart(shapes: Shape[]): Spot {
  if (shapes.length === 0) return { x: 0, y: 0 }
  return {
    x: Math.min(...shapes.map(({ x }) => x)),
    y: Math.max(...shapes.map(({ y, height }) => y + height)) + roomBelow,
  }
}

function findForward(shapes: Shape[], links: Link[]) {
  const seen = new Set<string>()
  const trail = new Set<string>()
  const forward: Link[] = []
  const follow = (id: string) => {
    if (seen.has(id)) return
    seen.add(id)
    trail.add(id)
    for (const link of links.filter(({ from }) => from === id)) {
      if (trail.has(link.to)) continue
      forward.push(link)
      follow(link.to)
    }
    trail.delete(id)
  }
  const isPointedAt = ({ id }: Shape) => links.some(({ to }) => to === id)
  for (const { id } of shapes.toSorted((one, other) => +isPointedAt(one) - +isPointedAt(other))) {
    follow(id)
  }
  return forward
}

function findColumns(shapes: Shape[], links: Link[]) {
  const forward = findForward(shapes, links)
  const depths = new Map<string, number>()
  const findDepth = (id: string): number => {
    const before = forward.filter(({ to }) => to === id)
    const depth = depths.get(id) ?? Math.max(-1, ...before.map(({ from }) => findDepth(from))) + 1
    depths.set(id, depth)
    return depth
  }
  const columns: Shape[][] = []
  for (const one of shapes) {
    const depth = findDepth(one.id)
    columns[depth] = [...(columns[depth] ?? []), one]
  }
  return columns.filter(Boolean)
}

function findGrid(shapes: Shape[]) {
  const count = Math.ceil(Math.sqrt(shapes.length))
  return Array.from({ length: count }, (_, column) =>
    shapes.filter((_, index) => index % count === column),
  ).filter(({ length }) => length > 0)
}

export function arrangeThings(shapes: Shape[], links: Link[], start: Spot) {
  const ids = new Set(shapes.map(({ id }) => id))
  const inside = links.filter(({ from, to }) => ids.has(from) && ids.has(to))
  const isConnected = inside.length > 0
  const columns = isConnected ? findColumns(shapes, inside) : findGrid(shapes)
  const rowHeight = findSize(shapes, 'height') + gap
  const rows = Math.max(0, ...columns.map(({ length }) => length))
  const spots = new Map<string, Spot>()
  let x = start.x
  for (const column of columns) {
    const width = findSize(column, 'width')
    const top = isConnected ? ((rows - column.length) * rowHeight) / 2 : 0
    column.forEach((one, row) => {
      const y = start.y + top + row * rowHeight
      const spare = isConnected ? (rowHeight - gap - one.height) / 2 : 0
      spots.set(one.id, { x: x + (isConnected ? (width - one.width) / 2 : 0), y: y + spare })
    })
    x += width + (isConnected ? arrowRoom : gap)
  }
  return spots
}
