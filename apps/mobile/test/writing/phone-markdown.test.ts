import { describe, expect, it } from 'vitest'
import {
  readDescription,
  writeDescription,
} from '../../src/shared/writing/editor/phone-markdown.ts'
import { changeText, readText } from '../../src/shared/writing/rows/row-text.ts'

const picture = '![The pier](/api/images/0b0b5a3e-6a55-4c0c-8a53-1f6f6e1f7a11 "1200x700")'
const mention = '[@Theo Berg](person:abc-1)'

describe('issue text as lines', () => {
  it.each([
    ['plain words', 'Hello\n\nThere'],
    ['marks', 'Some **bold**, *slanted* and `code` with [a link](https://example.com)'],
    ['lists', '- One\n- Two\n  - Inside\n\n1. First\n2. Second'],
    ['a checklist', '- [ ] Open\n- [x] Done'],
    ['a picture', `Before\n\n${picture}\n\nAfter`],
    ['a heading, a quote and code', '## Plan\n\n> Said so\n\n```\nconst a = 1\n```'],
    ['a mention', `Ask ${mention} about it`],
    ['nothing', ''],
  ])('gives back %s', (_name, text) => {
    expect(writeDescription(readDescription(text))).toBe(text)
  })

  it('keeps what it has no block for as the text that was typed', () => {
    const table = '| a | b |\n| - | - |\n| 1 | 2 |'
    const lines = readDescription(table).map(({ block }) => readText(block))
    expect(lines.join('\n')).toBe(table)
  })

  it('keeps a mention while someone writes after it, and lets go when the name changes', () => {
    const change = (from: string, to: string) =>
      writeDescription(
        readDescription(mention).map((row) => ({
          ...row,
          block: changeText(row.block, readText(row.block).replace(from, to)),
        })),
      )
    expect(change('Berg', 'Berg, please')).toBe(`${mention}, please`)
    expect(change('Theo', 'Thea')).toBe('@Thea Berg')
  })
})
