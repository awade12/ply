import { Extension, type JSONContent } from '@tiptap/core'
import { EditorContent, useEditor } from '@tiptap/react'
import type { IssueContext } from '../../issue/data/issue-context.ts'
import { documentExtensions } from '../editor/blocks/extensions.ts'
import { IssueBlockContext } from '../editor/blocks/issue-block.tsx'
import { compareBlocks } from './compare-content.ts'

const markedTypes = [
  'paragraph',
  'heading',
  'listItem',
  'taskItem',
  'blockquote',
  'codeBlock',
  'horizontalRule',
  'imageBlock',
  'issueBlock',
]

const ChangeMarks = Extension.create({
  name: 'changeMarks',
  addGlobalAttributes: () => [
    {
      types: markedTypes,
      attributes: {
        change: {
          default: null,
          parseHTML: () => null,
          renderHTML: ({ change }) => (change ? { 'data-change': change } : {}),
        },
      },
    },
  ],
})

const extensions = [...documentExtensions, ChangeMarks]

type VersionTextProps = {
  content: JSONContent
  previous: JSONContent | null
  projectId: string | null
  context: IssueContext
}

export function VersionText({ content, previous, projectId, context }: VersionTextProps) {
  const blocks = previous
    ? compareBlocks(previous.content ?? [], content.content ?? [])
    : content.content
  const editor = useEditor({
    extensions,
    editable: false,
    content: { type: 'doc', content: blocks },
    editorProps: { attributes: { class: 'prose pb-24', 'aria-label': 'Doc text' } },
  })
  return (
    <IssueBlockContext value={{ projectId, context }}>
      <EditorContent editor={editor} />
    </IssueBlockContext>
  )
}
