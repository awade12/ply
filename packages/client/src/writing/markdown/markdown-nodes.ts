// How pictures and mentions look in Markdown. Each app adds its own way of drawing them.
import type { NodeConfig } from '@tiptap/core'
import { readImageLine, readMention, writeImageLine, writeMention } from '@tracker/contract'

type MarkdownRules = Required<
  Pick<NodeConfig, 'markdownTokenizer' | 'parseMarkdown' | 'renderMarkdown'>
>

export const imageMarkdown: MarkdownRules = {
  markdownTokenizer: {
    name: 'imageBlock',
    level: 'block',
    start: (source) => source.search(/^!\[/m),
    tokenize: (source) => {
      const found = readImageLine(source)
      return found && { type: 'imageBlock', ...found }
    },
  },
  parseMarkdown: ({ attrs }) => ({ type: 'imageBlock', attrs }),
  renderMarkdown: ({ attrs }) => writeImageLine(attrs),
}

export const mentionMarkdown: MarkdownRules = {
  markdownTokenizer: {
    name: 'personMention',
    level: 'inline',
    start: (source) => source.indexOf('[@'),
    tokenize: (source) => {
      const found = readMention(source)
      return found && { type: 'personMention', ...found }
    },
  },
  parseMarkdown: ({ attrs }) => ({ type: 'personMention', attrs }),
  renderMarkdown: ({ attrs }) => writeMention(attrs),
}
