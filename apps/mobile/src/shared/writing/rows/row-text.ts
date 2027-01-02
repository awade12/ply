// Typing changes only the letters that differ, so bold words and links around them stay as they are.
import type { Block, Mark, Row } from './rows.ts'

export type Run = { text: string; marks: Mark[] }

const endingTypes = ['link', 'personMention']
const wordTypes = ['paragraph', 'heading', 'codeBlock']
const isHalfLetter = (text: string, place: number) =>
  /[\uD800-\uDBFF]/.test(text.charAt(place - 1)) && /[\uDC00-\uDFFF]/.test(text.charAt(place))

const isSame = (one: Mark[], other: Mark[]) => JSON.stringify(one) === JSON.stringify(other)

export const canWrite = ({ block: { type, content = [] } }: Row) =>
  wordTypes.includes(type) && content.every((part) => ['text', 'hardBreak'].includes(part.type))

export const isCode = ({ block }: Row) => block.type === 'codeBlock'

export const readRuns = ({ content = [] }: Block): Run[] =>
  content.map(({ type, text = '', marks = [] }) => ({
    text: type === 'hardBreak' ? '\n' : text,
    marks,
  }))

export const readText = (block: Block) =>
  readRuns(block)
    .map(({ text }) => text)
    .join('')

export function cutRuns(runs: Run[], from: number, to = Number.POSITIVE_INFINITY) {
  let start = 0
  return runs.flatMap(({ text, marks }) => {
    const kept = text.slice(Math.max(from - start, 0), Math.max(to - start, 0))
    start += text.length
    return kept ? [{ text: kept, marks }] : []
  })
}

function writeRuns(runs: Run[], hasBreaks: boolean): Block[] {
  const joined: Run[] = []
  for (const { text, marks } of runs) {
    const last = joined.at(-1)
    if (last && isSame(last.marks, marks)) last.text += text
    else if (text) joined.push({ text, marks })
  }
  return joined.flatMap(({ text, marks }) => {
    const own = marks.length > 0 ? { marks } : {}
    if (!hasBreaks) return [{ type: 'text', text, ...own }]
    return text
      .split(/(\n)/)
      .filter(Boolean)
      .map((part) =>
        part === '\n' ? { type: 'hardBreak', ...own } : { type: 'text', text: part, ...own },
      )
  })
}

export function withRuns({ content: _old, ...block }: Block, runs: Run[]): Block {
  const content = writeRuns(runs, block.type !== 'codeBlock')
  return content.length > 0 ? { ...block, content } : block
}

export function changeText(block: Block, next: string): Block {
  const runs = readRuns(block)
  const before = readText(block)
  const most = Math.min(before.length, next.length)
  let start = 0
  while (start < most && before[start] === next[start]) start += 1
  if (isHalfLetter(before, start) || isHalfLetter(next, start)) start -= 1
  let end = 0
  while (end < most - start && before.at(-1 - end) === next.at(-1 - end)) end += 1
  const isSplit = (text: string) => isHalfLetter(text, text.length - end)
  if (end > 0 && (isSplit(before) || isSplit(next))) end -= 1

  const kept = cutRuns(runs, 0, start)
  const rest = cutRuns(runs, before.length - end)
  const beside = (kept.at(-1) ?? cutRuns(runs, 0, 1)[0])?.marks ?? []
  const after = rest[0]?.marks ?? []
  const marks = beside.filter(
    (one) => !endingTypes.includes(one.type) || after.some((other) => isSame([one], [other])),
  )
  const typed = next.slice(start, next.length - end)
  return withRuns(block, [...kept, { text: typed, marks }, ...rest])
}

export function cutBlock(block: Block, place: number): [Block, Block] {
  const runs = readRuns(block)
  return [withRuns(block, cutRuns(runs, 0, place)), withRuns(block, cutRuns(runs, place))]
}

export const joinBlocks = (one: Block, other: Block) =>
  withRuns(one, [...readRuns(one), ...readRuns(other)])
