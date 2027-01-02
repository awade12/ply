// Issue text is Markdown, turned into lines and back by the same rules as on the website.
// A mention is one piece there. Here it's words with a mark, and it stays a mention as long as nobody changes the name.
import { Node } from '@tiptap/core'
import { TaskItem, TaskList } from '@tiptap/extension-list'
import { StarterKit } from '@tiptap/starter-kit'
import { createConverter, imageMarkdown, mentionMarkdown } from '@tracker/client/markdown'
import { type Block, type Row, readRows, writeRows } from '../rows/rows.ts'

const attribute = { default: null }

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
  ...imageMarkdown,
})

const PersonMention = Node.create({
  name: 'personMention',
  group: 'inline',
  inline: true,
  atom: true,
  addAttributes: () => ({ personId: attribute, name: attribute }),
  ...mentionMarkdown,
})

const { readMarkdown, writeMarkdown } = createConverter([
  StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
  TaskList,
  TaskItem.configure({ nested: true }),
  ImageBlock,
  PersonMention,
])

const nameOf = (attrs: Block['attrs']) => `@${attrs?.name}`

function changeEach(block: Block, change: (block: Block) => Block): Block {
  const { content, ...own } = change(block)
  return content ? { ...own, content: content.map((child) => changeEach(child, change)) } : own
}

const showMention = (block: Block): Block =>
  block.type === 'personMention'
    ? {
        type: 'text',
        text: nameOf(block.attrs),
        marks: [{ type: 'personMention', attrs: block.attrs }],
      }
    : block

function keepMention(block: Block): Block {
  const mention = block.marks?.find(({ type }) => type === 'personMention')
  if (!mention) return block
  if (block.text === nameOf(mention.attrs)) return { type: 'personMention', attrs: mention.attrs }
  return { ...block, marks: block.marks?.filter((mark) => mark !== mention) }
}

export const readDescription = (text: string): Row[] =>
  readRows(changeEach(readMarkdown(text) as Block, showMention))

export const writeDescription = (rows: Row[]) =>
  writeMarkdown(changeEach(writeRows(rows), keepMention))
