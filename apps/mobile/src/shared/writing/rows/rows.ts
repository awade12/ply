// A note is a tree. Here it's a flat list of rows that remember what they sit in,
// so one row can change and everything else goes back exactly as it was.
import { z } from 'zod'

const mark = z.looseObject({
  type: z.string(),
  attrs: z.record(z.string(), z.unknown()).optional(),
})

const block = z.looseObject({
  type: z.string(),
  text: z.string().optional(),
  attrs: z.record(z.string(), z.unknown()).optional(),
  marks: z.array(mark).optional(),
  get content() {
    return z.array(block).optional()
  },
})

export type Mark = z.infer<typeof mark>
export type Block = z.infer<typeof block>
export type Holder = { id: number; block: Block }
export type Row = { id: number; within: Holder[]; block: Block }

const listTypes = ['bulletList', 'orderedList', 'taskList']
const itemTypes = ['listItem', 'taskItem']
const holderTypes = [...listTypes, ...itemTypes, 'blockquote']

let lastId = 0

export function takeId() {
  lastId += 1
  return lastId
}

export const isItem = (holder: Holder | undefined) =>
  holder !== undefined && itemTypes.includes(holder.block.type)

export const isIn = (row: Row | undefined, holder: Holder | undefined) =>
  row?.within.some(({ id }) => id === holder?.id) ?? false

export function readRows(content: unknown): Row[] {
  const rows: Row[] = []

  function walk(children: Block[], within: Holder[]) {
    for (const child of children) {
      const { content: inside, ...own } = child
      const isHolder = holderTypes.includes(child.type) && inside !== undefined && inside.length > 0
      if (isHolder) walk(inside, [...within, { id: takeId(), block: own }])
      else rows.push({ id: takeId(), within, block: child })
    }
  }

  walk(block.parse(content).content ?? [], [])
  return rows.length > 0 ? rows : [{ id: takeId(), within: [], block: { type: 'paragraph' } }]
}

export function writeRows(rows: Row[]) {
  const top: Block[] = []
  let open: { id: number; content: Block[] }[] = []
  for (const { within, block: own } of rows) {
    const apart = within.findIndex(({ id }, depth) => open[depth]?.id !== id)
    const shared = apart < 0 ? within.length : apart
    open = open.slice(0, shared)
    for (const { id, block: holder } of within.slice(shared)) {
      const content: Block[] = []
      const parent = open.at(-1)?.content ?? top
      parent.push({ ...holder, content })
      open.push({ id, content })
    }
    const parent = open.at(-1)?.content ?? top
    parent.push(own)
  }
  return { type: 'doc' as const, content: top }
}
