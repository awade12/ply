import { marked, type Token, type Tokens } from 'marked'

export type PageSection = { id: string; title: string; words: string }

export const makeId = (title: string) =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

export const isKind = <Kind extends Tokens.Generic>(
  token: Token,
  type: Kind['type'],
): token is Kind & Token => token.type === type

export const readBlocks = (text: string) =>
  marked.lexer(text).filter(({ type }) => type !== 'space')

export const readInline = (text: string) => marked.Lexer.lexInline(text)

export function listSections(text: string): PageSection[] {
  const [, ...parts] = text.split(/^## /m)
  return parts.map((part) => {
    const [title = '', ...lines] = part.split('\n')
    const words = lines
      .join(' ')
      .replace(/<!--.*?-->|\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/[`*|]|-{3,}/g, '')
      .replace(/\s+/g, ' ')
      .trim()
    return { id: makeId(title), title, words }
  })
}
