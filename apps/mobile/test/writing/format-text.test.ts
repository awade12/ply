import { describe, expect, it } from 'vitest'
import {
  findLink,
  hasMark,
  replaceText,
  setMark,
} from '../../src/shared/writing/rows/change/format-text.ts'
import {
  placeBelow,
  placeBlocks,
  removeBlock,
} from '../../src/shared/writing/rows/change/place-block.ts'
import {
  findSlash,
  followSign,
  typeAhead,
} from '../../src/shared/writing/rows/change/typed-signs.ts'
import { findPlace } from '../../src/shared/writing/rows/find-place.ts'
import { type Block, type Row, readRows, writeRows } from '../../src/shared/writing/rows/rows.ts'

const words = (text: string): Block => ({ type: 'paragraph', content: [{ type: 'text', text }] })
const bold = { type: 'bold' }
const rowsOf = (...content: Block[]) => readRows({ type: 'doc', content })
const idOf = (rows: Row[], index: number) => rows[index]?.id ?? -1

describe('formatting a selection', () => {
  const range = { start: 4, end: 8 }

  it('turns bold on for just those letters, and off again', () => {
    const block = setMark(words('Buy more lamps'), range, bold, true)
    expect(block.content).toEqual([
      { type: 'text', text: 'Buy ' },
      { type: 'text', text: 'more', marks: [bold] },
      { type: 'text', text: ' lamps' },
    ])
    expect(hasMark(block, range, 'bold')).toBe(true)
    expect(hasMark(block, { start: 0, end: 8 }, 'bold')).toBe(false)
    expect(setMark(block, range, bold, false)).toEqual(words('Buy more lamps'))
  })

  it('leaves code alone', () => {
    const code = {
      ...words('run'),
      content: [{ type: 'text', text: 'run', marks: [{ type: 'code' }] }],
    }
    expect(setMark(code, { start: 0, end: 3 }, bold, true)).toEqual(code)
  })

  it('finds the whole link around the cursor', () => {
    const link = { type: 'link', attrs: { href: 'https://example.com' } }
    const block = replaceText(words('See  now'), { start: 4, end: 4 }, 'here', [link])
    expect(findLink(block, 6)).toEqual({ start: 4, end: 8, address: 'https://example.com' })
    expect(findLink(block, 2)).toBeUndefined()
    expect(findLink(block, 10)).toBeUndefined()
  })
})

describe('typing signs', () => {
  it('opens the list after a slash that starts a word', () => {
    expect(findSlash('/', 1)).toEqual({ query: '', start: 0, end: 1 })
    expect(findSlash('Add /che', 8)).toEqual({ query: 'che', start: 4, end: 8 })
    expect(findSlash('and/or', 6)).toBeUndefined()
    expect(findSlash('/list done', 10)).toBeUndefined()
  })

  it.each([
    ['# ', 'heading'],
    ['- ', 'bulletList'],
    ['1. ', 'orderedList'],
    ['[] ', 'taskList'],
  ])('turns "%s" into a %s', (sign, type) => {
    const rows = rowsOf(words(`${sign}Lamps`))
    const change = followSign(rows, idOf(rows, 0), 'Lamps')
    const [first] = writeRows(change.rows).content
    expect(first?.type).toBe(type)
    expect(JSON.stringify(first)).toContain('"text":"Lamps"')
  })
})

it('keeps keys pressed before the next line took over', () => {
  const rows = rowsOf(words('One'), { type: 'paragraph' })
  const id = idOf(rows, 1)
  const fields = ['One', 'One-', 'One- ', 'One- t', 'One- tw', 'One- twp', 'One- Twp', 'One- Two']
  const type = (change: { rows: Row[]; focus?: { place: number } }, typed: string, index: number) =>
    typeAhead(change.rows, { id, place: change.focus?.place ?? 0 }, fields[index] ?? '', typed)
  const { rows: typed, focus } = fields.slice(1).reduce(type, { rows })
  expect(focus).toEqual({ id, place: 3 })
  expect(writeRows(typed).content).toEqual([
    words('One'),
    { type: 'bulletList', content: [{ type: 'listItem', content: [words('Two')] }] },
  ])
})

it('keeps a correction of the line above out of the next line', () => {
  const rows = rowsOf(words('Colours'), words('Th'))
  const aim = { id: idOf(rows, 1), place: 2 }
  expect(typeAhead(rows, aim, 'ColoursTh', 'ColorsTh')).toEqual({ rows })
  const { rows: typed } = typeAhead(rows, aim, 'ColoursTh', 'ColoursTo')
  expect(writeRows(typed).content).toEqual([words('Colours'), words('To')])
})

describe('pictures and issues', () => {
  const picture = { type: 'imageBlock', attrs: { imageId: 'one' } }

  it('takes the place of an empty line and leaves one below to write in', () => {
    const rows = rowsOf(words('Hello'), { type: 'paragraph' })
    const { rows: placed, focus } = placeBlocks(rows, idOf(rows, 1), [picture])
    expect(placed.map(({ block }) => block.type)).toEqual(['paragraph', 'imageBlock', 'paragraph'])
    expect(focus?.id).toBe(idOf(placed, 2))
    expect(removeBlock(placed, idOf(placed, 1))).toHaveLength(2)
  })
})

it('puts an issue made from a list line below the whole list', () => {
  const item = (text: string): Block => ({ type: 'listItem', content: [words(text)] })
  const issue = { type: 'issueBlock', attrs: { issueId: 'one' } }
  const list = { type: 'bulletList', content: [item('One'), item('Two')] }
  const rows = rowsOf(list, words('After'))
  const { content } = writeRows(placeBelow(rows, idOf(rows, 0), issue))
  expect(content).toEqual([list, issue, words('After')])
})

it('puts the cursor near the finger', () => {
  const line = { x: 0, width: 100, height: 20 }
  const lines = [
    { ...line, text: '0123456789', y: 0 },
    { ...line, text: 'abcde', y: 20, width: 50 },
  ]
  expect(findPlace(lines, 30, 5)).toBe(3)
  expect(findPlace(lines, 20, 30)).toBe(12)
  expect(findPlace(lines, 300, 90)).toBe(15)
})
