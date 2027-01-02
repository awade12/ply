// What stands in front of each row: a dot, a number or a checkbox, and only at the start of its item.
import { isIn, isItem, type Row } from './rows.ts'

export type RowSign = {
  depth: number
  isQuoted: boolean
  isDone: boolean
  sign?: string
  task?: boolean
}

export function readSigns(rows: Row[]): RowSign[] {
  const counts = new Map<number, number>()
  return rows.map((row, index) => {
    const { within } = row
    const item = within.findLast(isItem)
    const facts = {
      depth: within.filter(isItem).length,
      isQuoted: within.some(({ block }) => block.type === 'blockquote'),
      isDone: within.some(({ block }) => block.attrs?.checked === true),
    }
    if (!item || isIn(rows[index - 1], item)) return facts
    if (item.block.type === 'taskItem')
      return { ...facts, task: item.block.attrs?.checked === true }
    const list = within[within.indexOf(item) - 1]
    if (list?.block.type !== 'orderedList') return { ...facts, sign: '•' }
    const isGoingOn = isIn(rows[index - 1], list)
    const first = Number(list.block.attrs?.start ?? 1)
    const number = isGoingOn ? (counts.get(list.id) ?? first) + 1 : first
    counts.set(list.id, number)
    return { ...facts, sign: `${number}.` }
  })
}
