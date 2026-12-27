// writeLabel gives back the thing, tall enough for its words, and the label that belongs in it.
import { randomInt, randomUUID } from 'node:crypto'
import { findHeight, padding, wrapText } from './draw/lay-out.ts'
import { type BoardColor, boardColors, isNote, noteInk, readIssueId, type Shape } from './shape.ts'

export const thingKinds = ['note', 'box', 'circle', 'diamond', 'text', 'arrow'] as const

export type ThingKind = (typeof thingKinds)[number]

const types = {
  note: 'rectangle',
  box: 'rectangle',
  circle: 'ellipse',
  diamond: 'diamond',
  text: 'text',
  arrow: 'arrow',
} as const

const sizes = {
  note: [160, 160],
  box: [180, 90],
  circle: [180, 110],
  diamond: [220, 130],
  text: [0, 0],
  arrow: [0, 0],
} as const

const corners = { box: { type: 3 }, diamond: { type: 2 }, arrow: { type: 2 } }

const seedLimit = 2 ** 31
export const mark = () => ({ versionNonce: randomInt(seedLimit), updated: Date.now() })

export function makeShape(kind: ThingKind, color?: BoardColor): Shape {
  const [width, height] = sizes[kind]
  const note = kind === 'note'
  return {
    id: randomUUID(),
    type: types[kind],
    x: 0,
    y: 0,
    width,
    height,
    angle: 0,
    seed: randomInt(seedLimit),
    version: 1,
    ...mark(),
    index: null,
    isDeleted: false,
    locked: false,
    link: null,
    frameId: null,
    groupIds: [],
    opacity: 100,
    strokeStyle: 'solid',
    fillStyle: 'solid',
    strokeWidth: 2,
    strokeColor: note ? 'transparent' : boardColors[color ?? 'white'],
    backgroundColor: note ? boardColors[color ?? 'yellow'] : 'transparent',
    roughness: note ? 0 : 1,
    roundness: kind in corners ? corners[kind as keyof typeof corners] : null,
    boundElements: [],
    ...(note && { customData: { isNote: true } }),
    ...(kind === 'text' && textStyle),
    ...(kind === 'arrow' && {
      elbowed: false,
      startArrowhead: null,
      endArrowhead: 'arrow',
      lastCommittedPoint: null,
    }),
  }
}

const textStyle = {
  text: '',
  originalText: '',
  fontSize: 20,
  fontFamily: 5,
  lineHeight: 1.25,
  textAlign: 'left',
  verticalAlign: 'top',
  autoResize: true,
  containerId: null,
}

export function writeText(one: Shape, text: string): Shape {
  return { ...one, ...wrapText(text), originalText: text }
}

function findMiddle({ points = [] }: Shape) {
  const [bend, end] = [points[1] ?? [], points.at(-1) ?? []]
  const share = points.length > 2 ? 1 : 0.5
  const [x = 0, y = 0] = points.length > 2 ? bend : end
  return [x * share, y * share] as const
}

export function writeLabel(one: Shape, text: string, before = makeShape('text')) {
  const isArrow = one.type === 'arrow'
  const wrapped = wrapText(text, isArrow ? undefined : one)
  const height = isArrow ? one.height : Math.max(one.height, findHeight(one, wrapped.height))
  const holder = { ...one, height }
  const [middleX, middleY] = isArrow ? findMiddle(one) : [one.width / 2, height / 2]
  const ink = readIssueId(one) ? boardColors.white : one.strokeColor
  const place =
    isNote(one) || readIssueId(one)
      ? { x: one.x + padding, y: one.y + padding, textAlign: 'left', verticalAlign: 'top' }
      : {
          x: one.x + middleX - wrapped.width / 2,
          y: one.y + middleY - wrapped.height / 2,
          textAlign: 'center',
          verticalAlign: 'middle',
        }
  const label: Shape = {
    ...before,
    ...wrapped,
    ...place,
    originalText: text,
    containerId: one.id,
    strokeColor: isNote(one) ? noteInk : ink,
  }
  const others = (one.boundElements ?? []).filter(({ id }) => id !== label.id)
  return {
    holder: { ...holder, boundElements: [...others, { id: label.id, type: 'text' }] },
    label,
  }
}
