import { Placeholder } from '@tiptap/extensions'
import { Slice } from '@tiptap/pm/model'
import { EditorContent, useEditor } from '@tiptap/react'
import { readPlainText } from '@tracker/client/markdown'
import { type Ref, useImperativeHandle, useRef, useState } from 'react'
import { markdownExtensions } from '../blocks/text-extensions.ts'
import { type InsertHandle, InsertTools } from '../insert/insert-tools.tsx'
import { takeImages } from '../insert/take-images.ts'
import { type UploadImage, useImages } from '../insert/use-images.ts'
import { createMentionMenu, type MentionPerson } from '../mention/mention-menu.tsx'
import { isMenuOpen } from '../menu/render-menu.ts'
import { createSlashMenu } from '../menu/slash-menu.ts'
import { readMarkdown, writeMarkdown } from './convert-markdown.ts'

export type MarkdownHandle = { show: (text: string) => void }

type MarkdownEditorProps = {
  label: string
  placeholder?: string
  startText?: string
  startsFocused?: boolean
  people?: MentionPerson[]
  uploadImage: UploadImage
  onChange: (text: string) => void
  onSubmit?: () => void
  onCancel?: () => void
  onBlur?: () => void
  className?: string
  ref?: Ref<MarkdownHandle>
}

export function MarkdownEditor(props: MarkdownEditorProps) {
  const { label, placeholder = '', startText = '', startsFocused = false, uploadImage } = props
  const { people, onChange, onSubmit, onCancel, onBlur, className = '', ref } = props
  const latestPeople = useRef(people)
  latestPeople.current = people
  const tools = useRef<InsertHandle>(null)
  const { addImages, isAdding, problem } = useImages(uploadImage)
  const [start] = useState(() => readMarkdown(startText))
  const lastText = useRef<string>(undefined)
  const [extensions] = useState(() => [
    ...markdownExtensions,
    Placeholder.configure({ placeholder }),
    createSlashMenu((...choice) => tools.current?.choose(...choice)),
    ...(people ? [createMentionMenu(() => latestPeople.current ?? [])] : []),
  ])

  const editor = useEditor({
    extensions,
    content: start,
    autofocus: startsFocused && 'end',
    editorProps: {
      attributes: {
        class: `prose wrap-anywhere ${className}`,
        role: 'textbox',
        'aria-multiline': 'true',
        'aria-label': label,
      },
      ...takeImages((files, position) => void addImages(editor, files, position)),
      clipboardTextParser: (text, _place, isPlain, view) => {
        const content = isPlain ? readPlainText(text) : readMarkdown(text)
        return Slice.maxOpen(view.state.schema.nodeFromJSON(content).content)
      },
      handleKeyDown: (view, event) => {
        if (event.isComposing) return false
        if (event.key === 'Escape' && onCancel && !isMenuOpen(view.state)) {
          onCancel()
          return true
        }
        if (event.key !== 'Enter' || !(event.metaKey || event.ctrlKey)) return false
        onSubmit?.()
        return true
      },
    },
    onCreate: ({ editor: current }) => {
      lastText.current = writeMarkdown(current.getJSON())
    },
    onUpdate: ({ editor: current }) => {
      const text = writeMarkdown(current.getJSON())
      if (text === lastText.current) return
      lastText.current = text
      onChange(text)
    },
    onBlur,
  })

  useImperativeHandle(ref, () => ({
    show(text) {
      const content = readMarkdown(text)
      const next = writeMarkdown(content)
      if (next === lastText.current) return
      lastText.current = next
      editor.commands.setContent(content, { emitUpdate: false })
    },
  }))

  return (
    <div className="min-w-0">
      <InsertTools
        ref={tools}
        editor={editor}
        onImages={(files, position) => void addImages(editor, files, position)}
      />
      <EditorContent editor={editor} />
      {isAdding && (
        <p role="status" className="mt-2 font-normal text-ink-soft">
          Adding your image…
        </p>
      )}
      {problem && (
        <p role="alert" className="mt-2 text-danger">
          {problem}
        </p>
      )}
    </div>
  )
}
