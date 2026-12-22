// Puts a block on its own line after the text at a position, with an empty line below to keep typing.
import type { Editor, JSONContent } from '@tiptap/core'

export function placeBlock(editor: Editor, position: number, block: JSONContent) {
  const { doc } = editor.state
  const place = doc.resolve(Math.min(position, doc.content.size))
  const isInText = place.parent.isTextblock
  const isEmptyLine = isInText && place.parent.content.size === 0
  const start = isInText ? (isEmptyLine ? place.before() : place.after()) : place.pos
  const end = isEmptyLine ? place.after() : start
  editor
    .chain()
    .insertContentAt({ from: start, to: end }, [block, { type: 'paragraph' }])
    .focus(start + 2)
    .run()
}
