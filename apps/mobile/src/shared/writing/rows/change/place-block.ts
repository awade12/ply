// Pictures and issues stand on a line of their own, with a line below to keep writing.
// An issue made from someone's words goes below the whole list they are in, like on the website.
import { canWrite, readText } from '../row-text.ts'
import { type Block, isIn, isItem, type Row, takeId } from '../rows.ts'
import type { Change } from './change-rows.ts'

const makeLine = (within: Row['within']): Row => ({
  id: takeId(),
  within,
  block: { type: 'paragraph' },
})

export function placeBlocks(rows: Row[], id: number, blocks: Block[]): Change {
  const found = rows.findIndex((row) => row.id === id)
  const index = found < 0 ? rows.length - 1 : found
  const row = rows[index]
  const within = row?.within ?? []
  const isReplaced = row && canWrite(row) && !readText(row.block) && !isItem(within.at(-1))
  const placed = blocks.map((block) => ({ id: takeId(), within, block }))
  const line = makeLine(within)
  return {
    rows: rows.toSpliced(isReplaced ? index : index + 1, isReplaced ? 1 : 0, ...placed, line),
    focus: { id: line.id, place: 0 },
  }
}

export function placeBelow(rows: Row[], id: number, block: Block): Row[] {
  const row = rows.find((each) => each.id === id)
  const holder = row?.within[0]
  const last = rows.findLastIndex((each) => (holder ? isIn(each, holder) : each.id === id))
  const index = last < 0 ? rows.length : last + 1
  const placed = { id: takeId(), within: [], block }
  return rows.toSpliced(index, 0, placed, ...(index === rows.length ? [makeLine([])] : []))
}

export function removeBlock(rows: Row[], id: number): Row[] {
  const rest = rows.filter((row) => row.id !== id)
  return rest.length > 0 ? rest : [makeLine([])]
}
