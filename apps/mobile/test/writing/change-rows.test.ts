// The web editor refuses a note that breaks its rules, so every change is checked against those same rules.
import { getSchema, Node } from '@tiptap/core'
import { TaskItem, TaskList } from '@tiptap/extension-list'
import { StarterKit } from '@tiptap/starter-kit'
import { describe, expect, it } from 'vitest'
import {
  addRow,
  eraseBack,
  type RowKind,
  setKind,
  splitRow,
  toggleRow,
} from '../../src/shared/writing/rows/change/change-rows.ts'
import { followTyping } from '../../src/shared/writing/rows/change/follow-typing.ts'
import { readSigns } from '../../src/shared/writing/rows/read-signs.ts'
import { canWrite, changeText, isCode, readText } from '../../src/shared/writing/rows/row-text.ts'
import { type Row, readRows, writeRows } from '../../src/shared/writing/rows/rows.ts'

const atom = (name: string) =>
  Node.create({
    name,
    group: 'block',
    atom: true,
    addAttributes: () => ({ imageId: { default: null }, issueId: { default: null } }),
  })
const schema = getSchema([
  StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
  TaskList,
  TaskItem.configure({ nested: true }),
  atom('imageBlock'),
  atom('issueBlock'),
])
const isValid = (content: unknown) => schema.nodeFromJSON(content).check()

const text = (words: string, ...marks: string[]) => ({
  type: 'text',
  text: words,
  ...(marks.length > 0 && { marks: marks.map((type) => ({ type })) }),
})
const paragraph = (...content: object[]) => ({
  type: 'paragraph',
  ...(content.length && { content }),
})
const item = (...content: object[]) => ({ type: 'listItem', content })
const task = (checked: boolean, ...content: object[]) => ({
  type: 'taskItem',
  attrs: { checked },
  content,
})

const link = { type: 'text', text: 'the plan', marks: [{ type: 'link', attrs: { href: '/plan' } }] }
const note = {
  type: 'doc',
  content: [
    { type: 'heading', attrs: { level: 1 }, content: [text('Trip')] },
    paragraph(text('Read '), link, text(' and '), text('be ready', 'bold')),
    {
      type: 'bulletList',
      content: [
        item(paragraph(text('One')), {
          type: 'orderedList',
          attrs: { start: 3 },
          content: [item(paragraph(text('Inside'))), item(paragraph(text('Too')))],
        }),
        item(paragraph(text('Two')), paragraph(text('More about two'))),
      ],
    },
    { type: 'imageBlock', attrs: { imageId: 'a', issueId: null } },
    {
      type: 'taskList',
      content: [
        task(true, paragraph(text('Done'))),
        task(false, paragraph(text('Not yet')), {
          type: 'taskList',
          content: [task(false, paragraph(text('Deep 👍')))],
        }),
      ],
    },
    { type: 'blockquote', content: [paragraph(text('Said'), { type: 'hardBreak' }, text('so'))] },
    { type: 'issueBlock', attrs: { imageId: null, issueId: 'b' } },
    { type: 'codeBlock', content: [text('let a\nlet b')] },
    { type: 'horizontalRule' },
    paragraph(),
  ],
}

const find = (rows: Row[], words: string) => {
  const row = rows.find(({ block }) => readText(block) === words)
  if (!row) throw new Error(`No row says ${words}`)
  return row
}
const describeRows = (rows: Row[]) => {
  const signs = readSigns(rows)
  return rows.map(({ block }, index) => {
    const { depth = 0, sign, task: isDone } = signs[index] ?? {}
    const mark = sign ?? (isDone === undefined ? '' : isDone ? '[x]' : '[ ]')
    return `${'  '.repeat(depth)}${mark} ${readText(block) || block.type}`
  })
}

describe('a note as rows', () => {
  it('goes back exactly as it was', () => {
    expect(writeRows(readRows(note))).toEqual(note)
    isValid(note)
  })

  it('keeps bold words and links while someone types around them', () => {
    const row = find(readRows(note), 'Read the plan and be ready')
    const first = changeText(row.block, 'Read the plan first and be ready')
    const typed = changeText(first, 'Read the plan first and be ready!')
    expect(typed.content).toEqual([
      text('Read '),
      link,
      text(' first and '),
      text('be ready!', 'bold'),
    ])
  })

  it('never cuts an emoji in half', () => {
    const row = find(readRows(note), 'Deep 👍')
    expect(changeText(row.block, 'Deep 👎').content).toEqual([text('Deep 👎')])
  })

  it('starts the next task on Enter, and leaves the list on an empty one', () => {
    const rows = readRows({
      type: 'doc',
      content: [{ type: 'taskList', content: [task(true, paragraph(text('Pack')))] }],
    })
    const next = splitRow(rows, find(rows, 'Pack').id, 4)
    expect(describeRows(next.rows)).toEqual(['  [x] Pack', '  [ ] paragraph'])
    const left = splitRow(next.rows, next.focus?.id ?? 0, 0)
    expect(describeRows(left.rows)).toEqual(['  [x] Pack', ' paragraph'])
  })

  it('numbers a list from where it starts', () => {
    expect(describeRows(readRows(note)).slice(2, 7)).toEqual([
      '  • One',
      '    3. Inside',
      '    4. Too',
      '  • Two',
      '   More about two',
    ])
  })

  it('joins rows on Backspace and says where to go on', () => {
    const rows = readRows({
      type: 'doc',
      content: [paragraph(text('One')), paragraph(text('Two'))],
    })
    const { id } = find(rows, 'Two')
    const { rows: joined, focus } = eraseBack(rows, id)
    expect(writeRows(joined).content).toEqual([paragraph(text('OneTwo'))])
    expect(focus).toEqual({ id, place: 3 })
    expect(joined.map((row) => row.id)).toEqual([id])
  })

  it('keeps joined words when a key comes in before the field shows them', () => {
    expect(followTyping('', 'Call the shop', 't')).toBe('Call the shopt')
    expect(followTyping('t', 'Call the shopt', 'to')).toBe('Call the shopto')
    expect(followTyping('soon', 'Call soon', 'sooner')).toBe('Call sooner')
    expect(followTyping('', 'Call the shop', 'Call the shops')).toBe('Call the shops')
    expect(followTyping('', 'Call the shop', 'Call the sho')).toBe('Call the sho')
  })

  it('never keeps moved words twice when a key comes in after Enter', () => {
    expect(followTyping('Call the shop', 'Call', 'Callx the shop')).toBe('Callx')
    expect(followTyping('Call', '', 'xCall')).toBe('x')
    expect(followTyping('Call the shop', 'Call', 'Calls')).toBe('Calls')
  })

  it('leaves the sign out when someone types on without a pause', () => {
    expect(followTyping('- ', '', '- W')).toBe('W')
    expect(followTyping('- W', 'W', '- We')).toBe('We')
    expect(followTyping('- We', 'We', 'We ')).toBe('We ')
    expect(followTyping('# Plan', 'Plan', '# My Plan')).toBe('My Plan')
  })

  it('checks only the task that was tapped', () => {
    const rows = readRows(note)
    const before = describeRows(rows)
    const after = describeRows(toggleRow(rows, find(rows, 'Not yet').id))
    expect(after.filter((line, index) => line !== before[index])).toEqual(['  [x] Not yet'])
  })

  it('stays a note the web can open, whatever someone does', () => {
    let seed = 7
    const pick = (count: number) => {
      seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648
      return Math.floor((seed / 2_147_483_648) * count)
    }
    const kinds: RowKind[] = ['text', 'heading', 'bulletList', 'orderedList', 'taskList']
    for (let round = 0; round < 300; round += 1) {
      let rows = readRows(note)
      for (let step = 0; step < 40; step += 1) {
        const row = rows[pick(rows.length)]
        if (!row || !canWrite(row)) continue
        const words = readText(row.block)
        const place = pick(words.length + 1)
        const change = pick(6)
        if (change === 0) rows = splitRow(rows, row.id, place).rows
        if (change === 1) rows = eraseBack(rows, row.id).rows
        if (change === 2 && !isCode(row)) rows = setKind(rows, row.id, kinds[pick(5)] ?? 'text')
        if (change === 3) rows = toggleRow(rows, row.id)
        if (change === 4) rows = addRow(rows).rows
        if (change === 5) {
          const block = changeText(
            row.block,
            `${words.slice(0, place)}x\ny${words.slice(place + 2)}`,
          )
          rows = rows.map((each) => (each.id === row.id ? { ...each, block } : each))
        }
        const written = writeRows(rows)
        isValid(written)
        expect(new Set(rows.map(({ id }) => id)).size).toBe(rows.length)
        expect(JSON.stringify(written).isWellFormed()).toBe(true)
      }
      const kept = writeRows(rows)
      expect(JSON.stringify(kept)).toContain('"imageId":"a"')
      expect(JSON.stringify(kept)).toContain('"issueId":"b"')
    }
  }, 60_000)
})
