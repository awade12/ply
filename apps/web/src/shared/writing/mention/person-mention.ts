import { Node } from '@tiptap/core'
import { readMention, writeMention } from '@tracker/contract'

const nameOf = (attrs: Record<string, unknown>) => `@${attrs.name}`

export const PersonMention = Node.create({
  name: 'personMention',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: false,
  addAttributes: () => ({
    personId: {
      parseHTML: (element: HTMLElement) => element.dataset.personId,
      renderHTML: ({ personId }) => ({ 'data-person-id': personId }),
    },
    name: {
      parseHTML: (element: HTMLElement) => element.textContent?.replace(/^@/, ''),
      renderHTML: () => ({}),
    },
  }),
  parseHTML: () => [{ tag: 'span[data-person-id]' }],
  renderHTML: ({ node, HTMLAttributes }) => ['span', HTMLAttributes, nameOf(node.attrs)],
  renderText: ({ node }) => nameOf(node.attrs),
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
})
