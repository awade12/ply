import { Node } from '@tiptap/core'
import { mentionMarkdown } from '@tracker/client/markdown'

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
  ...mentionMarkdown,
})
