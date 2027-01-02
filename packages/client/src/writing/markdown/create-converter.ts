// Issues and comments are stored as Markdown, so apps like Claude can read and write them.
// Tables, HTML and pictures from other sites have no block here. They stay as the text that was typed.
// Text that only looks like a list or heading gets a marker first, which turns into a backslash.
import { type Extensions, getSchema, type JSONContent } from '@tiptap/core'
import { MarkdownManager } from '@tiptap/markdown'

const marker = '\uE000'
const plainStart = /^(\s{0,3})(?=[-+=]|#{1,6}(?:\s|$))/
const emptyEnds = /^(?:&nbsp;|\s)+|(?:&nbsp;|\s)+$/g
const plainNumber = /^(\s{0,3}\d+)(?=[.)](?:\s|$))/

function markPlainText(node: JSONContent): JSONContent {
  if (!node.content) return node
  if (node.type !== 'paragraph') return { ...node, content: node.content.map(markPlainText) }
  const content = node.content.map((child, index, all) => {
    const isLineStart = index === 0 || all[index - 1]?.type === 'hardBreak'
    if (!isLineStart || child.marks?.length || !child.text) return child
    const text = child.text.replace(plainStart, `$1${marker}`).replace(plainNumber, `$1${marker}`)
    return { ...child, text }
  })
  return { ...node, content }
}

export function readPlainText(text: string): JSONContent {
  const lines = text.split(/\r?\n/).map((line) => ({
    type: 'paragraph',
    content: line ? [{ type: 'text', text: line }] : [],
  }))
  return { type: 'doc', content: lines }
}

export function createConverter(extensions: Extensions) {
  const schema = getSchema(extensions)
  const converter = new MarkdownManager({ extensions })
  converter.instance.use({
    breaks: true,
    tokenizer: {
      html: () => undefined,
      tag: () => undefined,
      table: () => undefined,
      link: (source) => (source.startsWith('!') ? undefined : false),
    },
  })
  return {
    schema,
    writeMarkdown: (content: JSONContent) =>
      converter.serialize(markPlainText(content)).replaceAll(marker, '\\').replace(emptyEnds, ''),
    readMarkdown(text: string): JSONContent {
      const content = converter.parse(text)
      try {
        schema.nodeFromJSON(content).check()
        return content
      } catch {
        return readPlainText(text)
      }
    },
  }
}
