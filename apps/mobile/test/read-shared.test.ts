import { expect, test } from 'vitest'
import { readShared } from '../src/features/share/read-shared.ts'

const text = (value: string) => ({ shareType: 'text', value })
const url = (value: string) => ({ shareType: 'url', value })

test('a link goes in the text and leaves the title empty', () => {
  const { title, blocks } = readShared([url('https://example.com/bikes?id=9')])
  expect(title).toBe('')
  expect(blocks).toHaveLength(1)
  expect(blocks[0]?.content?.[0]?.marks).toEqual([
    { type: 'link', attrs: { href: 'https://example.com/bikes?id=9' } },
  ])
})

test('one short line becomes the title, with its link below', () => {
  const { title, blocks } = readShared([text('Bike nine is broken\nhttps://example.com/9')])
  expect(title).toBe('Bike nine is broken')
  expect(blocks).toHaveLength(1)
})

test('the same link is added once', () => {
  expect(readShared([url('https://a.example'), text('https://a.example')]).blocks).toHaveLength(1)
})

test('longer words go in the text, line by line, without becoming Markdown', () => {
  const { title, blocks } = readShared([text('Hello,\n\n# 9 rings by itself.\n\nThanks')])
  expect(title).toBe('')
  expect(blocks.map(({ type, content }) => [type, content?.[0]?.text])).toEqual([
    ['paragraph', 'Hello,'],
    ['paragraph', '# 9 rings by itself.'],
    ['paragraph', 'Thanks'],
  ])
})

test('an address that could do harm stays plain words', () => {
  expect(readShared([url('javascript:alert(1)')])).toEqual({
    title: 'javascript:alert(1)',
    blocks: [],
  })
})
