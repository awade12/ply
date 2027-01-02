// What someone types to shape a line: "/" opens the list of blocks, and "# ", "- ", "1. " or "[] " at the start turn
// into a heading, a list or a checklist. Keys pressed before the next line has taken over are typed ahead into it.
import { readText } from '../row-text.ts'
import type { Row } from '../rows.ts'
import { type Change, type RowKind, readKind, setKind } from './change-rows.ts'
import { findEdit } from './follow-typing.ts'
import { replaceText } from './format-text.ts'

const slash = /(?:^|\s)\/([^\s/]*)$/
const starts: { sign: RegExp; kind: RowKind }[] = [
  { sign: /^#{1,3} /, kind: 'heading' },
  { sign: /^[-*+] /, kind: 'bulletList' },
  { sign: /^1[.)] /, kind: 'orderedList' },
  { sign: /^\[ ?\] /, kind: 'taskList' },
]

export function findSlash(text: string, place: number) {
  const query = text.slice(0, place).match(slash)?.[1]
  return query === undefined ? undefined : { query, start: place - query.length - 1, end: place }
}

export function followSign(rows: Row[], id: number, before: string): Change {
  const row = rows.find((each) => each.id === id)
  if (!row) return { rows }
  const text = readText(row.block)
  const found = starts.find(({ sign }) => sign.test(text) && !sign.test(before))
  const kind = readKind(row)
  const canTurn = kind === 'text' || (kind === 'bulletList' && found?.kind === 'taskList')
  if (!found || !canTurn) return { rows }
  const length = text.match(found.sign)?.[0].length ?? 0
  const block = replaceText(row.block, { start: 0, end: length }, '')
  const cleared = rows.map((each) => (each.id === id ? { ...each, block } : each))
  const level = found.kind === 'heading' ? length - 1 : undefined
  return { rows: setKind(cleared, id, found.kind, level) }
}

type Focus = { id: number; place: number }

export function typeAhead(
  rows: Row[],
  { id, place }: Focus,
  before: string,
  after: string,
): Change {
  const row = rows.find((each) => each.id === id)
  const edit = findEdit(before, after)
  const tail = before.length - edit.start - edit.removed
  if (!row || edit.size === 0 || tail > place) return { rows }
  const end = place - tail
  const start = Math.max(end - edit.removed, 0)
  const words = readText(row.block)
  const block = replaceText(
    row.block,
    { start, end },
    edit.added.slice(Math.max(edit.removed - end, 0)),
  )
  const typed = rows.map((each) => (each.id === id ? { ...each, block } : each))
  const next = followSign(typed, id, words)
  const now = next.rows.find((each) => each.id === id)
  const grown = now ? readText(now.block).length - words.length : 0
  return { rows: next.rows, focus: { id, place: place + grown } }
}
