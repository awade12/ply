// Marks each block as added or removed. Lists are compared item by item, so one new item stands out alone.
import type { JSONContent } from '@tiptap/core'

type Change = 'added' | 'removed'

const listTypes = new Set(['bulletList', 'orderedList', 'taskList'])

const markBlock = (block: JSONContent, change: Change): JSONContent => ({
  ...block,
  attrs: { ...block.attrs, change },
})

function markSide(block: JSONContent, change: Change): JSONContent {
  if (!listTypes.has(block.type ?? '')) return markBlock(block, change)
  return { ...block, content: block.content?.map((item) => markBlock(item, change)) }
}

function mergeGap(removed: JSONContent[], added: JSONContent[]): JSONContent[] {
  const merged: JSONContent[] = []
  const left = [...added]
  for (const block of removed) {
    const pair = listTypes.has(block.type ?? '')
      ? left.findIndex(({ type }) => type === block.type)
      : -1
    if (pair < 0) {
      merged.push(markSide(block, 'removed'))
      continue
    }
    const [match, ...earlier] = left.splice(0, pair + 1).reverse()
    merged.push(...earlier.reverse().map((item) => markSide(item, 'added')))
    merged.push({ ...match, content: compareBlocks(block.content ?? [], match?.content ?? []) })
  }
  return [...merged, ...left.map((block) => markSide(block, 'added'))]
}

function countShared(before: string[], after: string[]) {
  const table = Array.from({ length: before.length + 1 }, () =>
    new Array<number>(after.length + 1).fill(0),
  )
  const read = (row: number, column: number) => table[row]?.[column] ?? 0
  for (let row = before.length - 1; row >= 0; row--) {
    for (let column = after.length - 1; column >= 0; column--) {
      const cells = table[row]
      if (!cells) continue
      cells[column] =
        before[row] === after[column]
          ? read(row + 1, column + 1) + 1
          : Math.max(read(row + 1, column), read(row, column + 1))
    }
  }
  return read
}

export function compareBlocks(before: JSONContent[], after: JSONContent[]): JSONContent[] {
  const beforeKeys = before.map((block) => JSON.stringify(block))
  const afterKeys = after.map((block) => JSON.stringify(block))
  const shared = countShared(beforeKeys, afterKeys)
  const result: JSONContent[] = []
  let removed: JSONContent[] = []
  let added: JSONContent[] = []
  let row = 0
  let column = 0

  while (row < before.length || column < after.length) {
    const old = before[row]
    const current = after[column]
    if (old && current && beforeKeys[row] === afterKeys[column]) {
      result.push(...mergeGap(removed, added), current)
      removed = []
      added = []
      row++
      column++
    } else if (old && (!current || shared(row + 1, column) >= shared(row, column + 1))) {
      removed.push(old)
      row++
    } else if (current) {
      added.push(current)
      column++
    }
  }
  return [...result, ...mergeGap(removed, added)]
}
