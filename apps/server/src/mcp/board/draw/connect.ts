// Arrows run straight from edge to edge, and curve around anything in between.
// Two arrows that go back and forth between the same things run beside each other.
import type { Shape } from '../shape.ts'

type Point = readonly [x: number, y: number]

const arrowGap = 8
const twinGap = 18
const clearance = 24
const bends = Array.from({ length: 12 }, (_, index) => (index + 1) * 40)
const samples = Array.from({ length: 21 }, (_, index) => index / 20)

const findCenter = ({ x, y, width, height }: Shape): Point => [x + width / 2, y + height / 2]

function findEdge(from: Shape, [toX, toY]: Point): Point {
  const [x, y] = findCenter(from)
  const [dx, dy] = [toX - x, toY - y]
  const length = Math.hypot(dx, dy) || 1
  const across = Math.abs(dx) / (from.width / 2 || 1)
  const down = Math.abs(dy) / (from.height / 2 || 1)
  const reach = {
    ellipse: Math.hypot(across, down),
    diamond: across + down,
  }[from.type]
  const part = 1 / (reach ?? (Math.max(across, down) || 1)) + arrowGap / length
  return [x + dx * part, y + dy * part]
}

const isBlocked = ([x, y]: Point, [endX, endY]: Point, things: Shape[]) =>
  samples.some((part) => {
    const [atX, atY] = [x + (endX - x) * part, y + (endY - y) * part]
    return things.some(
      (one) =>
        atX > one.x - clearance &&
        atX < one.x + one.width + clearance &&
        atY > one.y - clearance &&
        atY < one.y + one.height + clearance,
    )
  })

function moveAside([x, y]: Point, from: Point, to: Point, distance: number): Point {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]]
  const share = distance / (Math.hypot(dx, dy) || 1)
  return [x - dy * share, y + dx * share]
}

function findPath(from: Shape, to: Shape, between: Shape[], hasTwin: boolean): Point[] {
  const start = findEdge(from, findCenter(to))
  const end = findEdge(to, findCenter(from))
  const aside = hasTwin ? twinGap : 0
  const straight = [start, end].map((point) => moveAside(point, start, end, aside))
  if (!isBlocked(start, end, between)) return straight
  const middle: Point = [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2]
  for (const distance of bends.flatMap((bend) => [bend, -bend])) {
    const bend = moveAside(middle, start, end, distance)
    const [first, last] = [findEdge(from, bend), findEdge(to, bend)]
    if (!isBlocked(first, bend, between) && !isBlocked(bend, last, between)) {
      return [first, bend, last]
    }
  }
  return straight
}

export function connect(from: Shape, to: Shape, things: Iterable<Shape>) {
  const all = [...things]
  const hasTwin = all.some(
    ({ startBinding, endBinding }) =>
      startBinding?.elementId === to.id && endBinding?.elementId === from.id,
  )
  const isInTheWay = ({ id, type, containerId }: Shape) =>
    ![from.id, to.id].includes(id) &&
    !containerId &&
    !['arrow', 'line', 'freedraw', 'frame'].includes(type)
  const path = findPath(from, to, all.filter(isInTheWay), hasTwin)
  const [x, y] = path[0] ?? findCenter(from)
  const points = path.map(([atX, atY]) => [atX - x, atY - y])
  const measure = (side: 0 | 1) => {
    const values = points.map((point) => point[side] ?? 0)
    return Math.max(...values) - Math.min(...values)
  }
  return {
    x,
    y,
    width: measure(0),
    height: measure(1),
    points,
    startBinding: { elementId: from.id, focus: 0, gap: arrowGap },
    endBinding: { elementId: to.id, focus: 0, gap: arrowGap },
  }
}
