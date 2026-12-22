// A mention is written in Markdown as [@Theo Berg](person:id), so it keeps working when a name changes.
import { z } from 'zod'

const written = String.raw`\[@((?:\\.|[^\]\\\n])+)\]\(person:([\w-]+)\)`
const mentionStart = new RegExp(`^${written}`)
const allMentions = new RegExp(written, 'g')

const readName = (name = '') => name.replace(/\\(.)/g, '$1')

export function readMention(text: string) {
  const [raw, name, personId] = text.match(mentionStart) ?? []
  return raw ? { raw, attrs: { personId, name: readName(name) } } : undefined
}

const mentionFacts = z.object({ personId: z.string(), name: z.string() })

export function writeMention(attrs: unknown) {
  const { personId, name } = mentionFacts.parse(attrs)
  return `[@${name.replace(/[\\[\]]/g, String.raw`\$&`)}](person:${personId})`
}

export const findMentionedIds = (text: string) => [
  ...new Set([...text.matchAll(allMentions)].flatMap(([, , personId]) => personId ?? [])),
]

export const showMentions = (text: string) =>
  text.replace(allMentions, (_, name: string) => `@${readName(name)}`)
