// What Enter, Backspace and the buttons above the keyboard do. An item in a list always starts with a paragraph.
// Joining keeps the row being typed in, so its field stays and the keyboard doesn't close for a moment.
import { canWrite, cutBlock, isCode, joinBlocks, readText } from '../row-text.ts'
import { type Block, type Holder, isIn, isItem, type Row, takeId } from '../rows.ts'

export type RowKind = 'text' | 'heading' | 'bulletList' | 'orderedList' | 'taskList'
export type Change = { rows: Row[]; focus?: { id: number; place: number; end?: number } }

const usualLevel = 2

const makeItem = (type: string): Holder => ({
  id: takeId(),
  block: type === 'taskItem' ? { type, attrs: { checked: false } } : { type },
})

const asParagraph = ({ content }: Block): Block =>
  content ? { type: 'paragraph', content } : { type: 'paragraph' }

const isFirstIn = (rows: Row[], index: number, holder: Holder | undefined) =>
  !isIn(rows[index - 1], holder)

function countFrom(rows: Row[], index: number, holder: Holder) {
  const end = rows.findIndex((row, place) => place > index && !isIn(row, holder))
  return (end < 0 ? rows.length : end) - index
}

function changeFrom(rows: Row[], index: number, holder: Holder, change: (row: Row) => Row) {
  const count = countFrom(rows, index, holder)
  return rows.map((row, place) => (place >= index && place < index + count ? change(row) : row))
}

const swap = (holder: Holder, next: Holder[]) => (row: Row) => {
  const depth = row.within.findIndex(({ id }) => id === holder.id)
  return { ...row, within: row.within.toSpliced(depth, 1, ...next) }
}

function lift(rows: Row[], index: number): Row[] {
  const row = rows[index]
  const inner = row?.within.at(-1)
  if (!row || !inner) return rows
  if (!isItem(inner)) {
    return rows.with(index, { ...row, within: row.within.slice(0, -1) })
  }
  const list = row.within.at(-2)
  const outer = row.within.at(-3)
  const lifted = changeFrom(rows, index, inner, (each) => ({
    ...each,
    within: each.within.filter(({ id }) => id !== inner.id && id !== list?.id),
  }))
  if (!outer || !isItem(outer)) return lifted
  const moved = changeFrom(lifted, index, outer, swap(outer, [makeItem(outer.block.type)]))
  return moved.with(index, { ...row, ...moved[index], block: asParagraph(row.block) })
}

export function splitRow(rows: Row[], id: number, place: number): Change {
  const index = rows.findIndex((row) => row.id === id)
  const row = rows[index]
  if (!row || isCode(row)) return { rows }
  const inner = row.within.at(-1)
  if (inner && readText(row.block) === '') {
    return { rows: lift(rows, index), focus: { id, place: 0 } }
  }
  const [before, after] = cutBlock(row.block, place)
  const isPlain = isItem(inner) || readText(after) === ''
  const next: Row = { ...row, id: takeId(), block: isPlain ? asParagraph(after) : after }
  const split = rows.toSpliced(index, 1, { ...row, block: before }, next)
  const focus = { id: next.id, place: 0 }
  if (!inner || !isItem(inner)) return { rows: split, focus }
  return {
    rows: changeFrom(split, index + 1, inner, swap(inner, [makeItem(inner.block.type)])),
    focus,
  }
}

export function eraseBack(rows: Row[], id: number): Change {
  const index = rows.findIndex((row) => row.id === id)
  const row = rows[index]
  if (!row) return { rows }
  const start = { id, place: 0 }
  if (row.block.type === 'heading') {
    return { rows: rows.with(index, { ...row, block: asParagraph(row.block) }), focus: start }
  }
  const inner = row.within.at(-1)
  if (inner && isFirstIn(rows, index, inner)) return { rows: lift(rows, index), focus: start }
  const previous = rows[index - 1]
  const isEmpty = readText(row.block) === ''
  if (!previous) return { rows }
  const place = readText(previous.block).length
  if (!canWrite(previous)) return { rows: isEmpty ? rows.toSpliced(index, 1) : rows }
  if (!isEmpty && (isCode(previous) || isCode(row))) return { rows }
  const block = isEmpty ? previous.block : joinBlocks(previous.block, row.block)
  return { rows: rows.toSpliced(index - 1, 2, { ...previous, id, block }), focus: { id, place } }
}

export function readKind({ block, within }: Row): RowKind | undefined {
  if (block.type === 'heading') return 'heading'
  if (block.type !== 'paragraph') return undefined
  if (!isItem(within.at(-1))) return 'text'
  const type = within.at(-2)?.block.type
  return type === 'orderedList' || type === 'taskList' ? type : 'bulletList'
}

function liftOut(rows: Row[], index: number): Row[] {
  return isItem(rows[index]?.within.at(-1)) ? liftOut(lift(rows, index), index) : rows
}

export function setKind(rows: Row[], id: number, kind: RowKind, level = usualLevel): Row[] {
  const index = rows.findIndex((row) => row.id === id)
  const row = rows[index]
  const current = row && readKind(row)
  if (!row || !current || current === kind) return rows
  if (kind === 'text' || kind === 'heading') {
    const { content } = row.block
    const free = liftOut(rows, index)
    const heading = { type: 'heading', attrs: { level }, ...(content && { content }) }
    const block = kind === 'heading' ? heading : asParagraph(row.block)
    return free.with(index, { ...row, ...free[index], block })
  }
  const inner = row.within.at(-1)
  const isInList = isItem(inner)
  const around = isInList ? row.within.slice(0, -2) : row.within
  const last = inner && isInList ? index + countFrom(rows, index, inner) : index + 1
  const beside = [rows[index - 1], rows[last]].map((near) => {
    const isBeside = around.every((holder, depth) => near?.within[depth]?.id === holder.id)
    return isBeside ? near?.within[around.length] : undefined
  })
  const known = beside.find((holder) => holder?.block.type === kind)
  const list = known ?? { id: takeId(), block: { type: kind } }
  const item = makeItem(kind === 'taskList' ? 'taskItem' : 'listItem')
  const block = asParagraph(row.block)
  if (!inner || !isInList)
    return rows.with(index, { ...row, block, within: [...around, list, item] })
  const depth = around.length
  const moved = changeFrom(rows, index, inner, (each) => ({
    ...each,
    within: each.within.toSpliced(depth, 2, list, item),
  }))
  return moved.with(index, { ...row, ...moved[index], block })
}

export function toggleRow(rows: Row[], id: number): Row[] {
  const task = rows.find((row) => row.id === id)?.within.findLast(isItem)
  if (task?.block.type !== 'taskItem') return rows
  const { attrs } = task.block
  const block = { ...task.block, attrs: { ...attrs, checked: !attrs?.checked } }
  return rows.map((row) => ({
    ...row,
    within: row.within.map((holder) => (holder.id === task.id ? { ...holder, block } : holder)),
  }))
}

export function addRow(rows: Row[]): Change {
  const last = rows.at(-1)
  if (last && last.within.length === 0 && readKind(last) === 'text' && !readText(last.block)) {
    return { rows, focus: { id: last.id, place: 0 } }
  }
  const id = takeId()
  return {
    rows: [...rows, { id, within: [], block: { type: 'paragraph' } }],
    focus: { id, place: 0 },
  }
}
