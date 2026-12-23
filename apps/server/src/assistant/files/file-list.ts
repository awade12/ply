// The names of added files are kept in one line of the message, so the chat can show them later.
import type { BetaContentBlockParam } from '@anthropic-ai/sdk/resources/beta'
import { z } from 'zod'

const start = 'Files they added: '

export const writeFileNames = (names: string[]) => `${start}${JSON.stringify(names)}`

export function readFileNames(blocks: BetaContentBlockParam[]) {
  const texts = blocks.flatMap((block) => (block.type === 'text' ? [block.text] : []))
  const line = texts.slice(0, -1).find((text) => text.startsWith(start))
  return line ? z.array(z.string()).parse(JSON.parse(line.slice(start.length))) : []
}
