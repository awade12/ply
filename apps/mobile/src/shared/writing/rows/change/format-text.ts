// Code can't be bold or hold a link, so formatting leaves it as it is.
import { cutRuns, readRuns, readText, withRuns } from '../row-text.ts'
import type { Block, Mark } from '../rows.ts'

export type Range = { start: number; end: number }

const isPlain = ({ marks }: { marks: Mark[] }) => marks.every(({ type }) => type !== 'code')

const readInside = (block: Block, { start, end }: Range) =>
  cutRuns(readRuns(block), start, end).filter((run) => isPlain(run) && run.text.trim())

export function hasMark(block: Block, range: Range, type: string) {
  const inside = readInside(block, range)
  return inside.length > 0 && inside.every(({ marks }) => marks.some((mark) => mark.type === type))
}

export function setMark(block: Block, { start, end }: Range, mark: Mark, isOn: boolean): Block {
  const runs = readRuns(block)
  const inside = cutRuns(runs, start, end).map((run) => {
    if (!isPlain(run)) return run
    const others = run.marks.filter(({ type }) => type !== mark.type)
    return { ...run, marks: isOn ? [...others, mark] : others }
  })
  return withRuns(block, [...cutRuns(runs, 0, start), ...inside, ...cutRuns(runs, end)])
}

export function replaceText(block: Block, { start, end }: Range, text: string, marks: Mark[] = []) {
  const runs = readRuns(block)
  return withRuns(block, [...cutRuns(runs, 0, start), { text, marks }, ...cutRuns(runs, end)])
}

export function findLink(block: Block, place: number) {
  let start = 0
  let found: (Range & { address: string }) | undefined
  for (const { text, marks } of readRuns(block)) {
    const end = start + text.length
    const address = marks.find(({ type }) => type === 'link')?.attrs?.href
    if (typeof address === 'string') {
      const isSame = found?.end === start && found.address === address
      found = { start: isSame ? (found?.start ?? start) : start, end, address }
      if (place <= end) return place >= found.start ? found : undefined
    }
    start = end
  }
  return undefined
}

export function readSelected(block: Block, { start, end }: Range) {
  return readText(block).slice(start, end).replace(/\s+/g, ' ').trim()
}
