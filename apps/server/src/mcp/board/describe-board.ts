// What an app needs to picture a board: every thing on it, what the arrows connect and what sits together.
import type { BoardContent } from '@tracker/contract'
import { boardColors, isNote, readIssueId, type Shape, shape } from './shape.ts'

const near = 60

const kinds: Record<string, string> = {
  rectangle: 'box',
  ellipse: 'circle',
  freedraw: 'drawing',
  image: 'picture',
}

function readKind(one: Shape) {
  if (readIssueId(one)) return 'issue'
  return isNote(one) ? 'note' : (kinds[one.type] ?? one.type)
}

export const listBoardIssues = ({ elements }: BoardContent) =>
  elements.flatMap((element) => readIssueId(shape.parse(element)) ?? [])

const readColor = (one: Shape) => {
  const code = (isNote(one) ? one.backgroundColor : one.strokeColor)?.toLowerCase()
  return Object.entries(boardColors).find(([, known]) => known === code)?.[0]
}

const isNear = (one: Shape, other: Shape) =>
  one.x - near <= other.x + other.width &&
  other.x - near <= one.x + one.width &&
  one.y - near <= other.y + other.height &&
  other.y - near <= one.y + one.height

function findGroups(shapes: Shape[]) {
  const left = new Set(shapes)
  const groups: string[][] = []
  for (const first of shapes) {
    if (!left.delete(first)) continue
    const group = [first]
    for (const member of group) {
      for (const other of left) {
        if (isNear(member, other) && left.delete(other)) group.push(other)
      }
    }
    if (group.length > 1) groups.push(group.map(({ id }) => id))
  }
  return groups
}

export function describeBoard({ elements }: BoardContent, names: Map<string, string>) {
  const shapes = elements.map((element) => shape.parse(element))
  const ids = new Set(shapes.map(({ id }) => id))
  const isLabel = ({ containerId }: Shape) => Boolean(containerId && ids.has(containerId))
  const labels = new Map(
    shapes.filter(isLabel).map((one) => [one.containerId, one.originalText ?? one.text]),
  )
  const things = shapes.filter((one) => !isLabel(one))
  const isLoose = ({ type }: Shape) => ['arrow', 'line', 'freedraw', 'frame'].includes(type)
  return {
    things: things.map((one) => ({
      id: one.id,
      kind: readKind(one),
      issue: names.get(readIssueId(one) ?? ''),
      text: labels.get(one.id) ?? one.originalText ?? one.text ?? one.name ?? undefined,
      color: readColor(one),
      inside: one.frameId ?? undefined,
      from: one.startBinding?.elementId,
      to: one.endBinding?.elementId,
      image: one.fileId ?? undefined,
      x: Math.round(one.x),
      y: Math.round(one.y),
      width: Math.round(one.width),
      height: Math.round(one.height),
    })),
    together: findGroups(things.filter((one) => !isLoose(one))),
  }
}
