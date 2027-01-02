import { DOMSerializer } from '@tiptap/pm/model'
import { createConverter } from '@tracker/client/markdown'
import { markdownExtensions } from '../blocks/text-extensions.ts'

const converter = createConverter(markdownExtensions)
export const { readMarkdown, writeMarkdown } = converter
const { schema } = converter
const serializer = DOMSerializer.fromSchema(schema)

export function drawMarkdown(text: string) {
  const drawing = serializer.serializeFragment(schema.nodeFromJSON(readMarkdown(text)).content)
  const box = document.createElement('div')
  box.append(drawing)
  for (const input of box.querySelectorAll('input')) input.disabled = true
  return [...box.childNodes]
}
