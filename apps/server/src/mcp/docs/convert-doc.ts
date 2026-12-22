// Docs are stored in the editor's own format. Agents read and write them as Markdown.
// Two lines are special: [[APP-12]] shows an issue, and ![caption](/api/images/id) shows a picture.
import { getSchema, type JSONContent, Node } from '@tiptap/core'
import { TaskItem, TaskList } from '@tiptap/extension-list'
import { MarkdownManager } from '@tiptap/markdown'
import { StarterKit } from '@tiptap/starter-kit'
import { readImageLine, writeImageLine } from '@tracker/contract'
import { refuse } from '../place/find-by-name.ts'

const issueLine = /^\[\[([^\]\n]+)\]\][ \t]*(?:\n+|$)/
const safeAddress = /^(https?:|mailto:|\/|#)/i

const attribute = { default: null }

const IssueBlock = Node.create({
  name: 'issueBlock',
  group: 'block',
  atom: true,
  addAttributes: () => ({ issueId: attribute }),
  markdownTokenizer: {
    name: 'issueBlock',
    level: 'block',
    start: (source) => source.search(/^\[\[/m),
    tokenize: (source) => {
      const [raw, issueId] = source.match(issueLine) ?? []
      return raw ? { type: 'issueBlock', raw, issueId } : undefined
    },
  },
  parseMarkdown: ({ issueId }) => ({ type: 'issueBlock', attrs: { issueId } }),
  renderMarkdown: ({ attrs }) => `[[${attrs?.issueId}]]`,
})

const ImageBlock = Node.create({
  name: 'imageBlock',
  group: 'block',
  atom: true,
  addAttributes: () => ({
    imageId: attribute,
    width: attribute,
    height: attribute,
    caption: attribute,
  }),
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
})

const extensions = [
  StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
  TaskList,
  TaskItem.configure({ nested: true }),
  ImageBlock,
  IssueBlock,
]
const converter = new MarkdownManager({ extensions })
const schema = getSchema(extensions)

export function changeBlocks(
  node: JSONContent,
  change: (block: JSONContent) => JSONContent,
): JSONContent {
  const { content, ...rest } = change(node)
  return content ? { ...rest, content: content.map((child) => changeBlocks(child, change)) } : rest
}

function removeUnsafeLinks({ marks, ...node }: JSONContent): JSONContent {
  if (!marks) return node
  const isSafe = ({ type, attrs }: (typeof marks)[number]) =>
    type !== 'link' || safeAddress.test(String(attrs?.href))
  return { ...node, marks: marks.filter(isSafe) }
}

export const writeMarkdown = (content: JSONContent) => converter.serialize(content)

export function readMarkdown(text: string): JSONContent {
  if (converter.instance.lexer(text).some(({ type }) => type === 'table')) {
    throw refuse('Docs cannot show tables yet. Use a list instead')
  }
  const parsed = changeBlocks(converter.parse(text), removeUnsafeLinks)
  return parsed.content?.length ? parsed : { type: 'doc', content: [{ type: 'paragraph' }] }
}

export function requireValid(content: JSONContent) {
  try {
    schema.nodeFromJSON(content).check()
  } catch {
    throw refuse('That text could not be turned into a doc. Try simpler formatting')
  }
  return { ...content, type: 'doc' as const }
}
