// One short line becomes the title. Anything longer goes in the text, word for word, so a # from an email stays a #.
import { shortenAddress } from '@tracker/client'
import type { Block } from '../../shared/writing/rows/rows.ts'

export type SharedWords = { shareType: string; value: string }

const maxTitle = 120
const isAddress = (text: string) => /^https?:\/\/\S+$/.test(text)

const writeLine = (text: string): Block => ({
  type: 'paragraph',
  content: [{ type: 'text', text }],
})

const writeAddress = (href: string): Block => ({
  type: 'paragraph',
  content: [
    { type: 'text', text: shortenAddress(href), marks: [{ type: 'link', attrs: { href } }] },
  ],
})

export function readShared(shared: SharedWords[]) {
  const lines = shared
    .filter(({ shareType }) => shareType === 'text' || shareType === 'url')
    .flatMap(({ value }) => value.split(/\s*\n\s*/))
    .map((line) => line.trim())
    .filter(Boolean)
  const addresses = [...new Set(lines.filter(isAddress))]
  const words = lines.filter((line) => !isAddress(line))
  const [only = ''] = words
  const isTitle = words.length === 1 && only.length <= maxTitle
  return {
    title: isTitle ? only : '',
    blocks: [...(isTitle ? [] : words.map(writeLine)), ...addresses.map(writeAddress)],
  }
}
