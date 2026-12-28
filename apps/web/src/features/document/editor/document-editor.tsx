import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import type { Editor } from '@tiptap/core'
import { Placeholder } from '@tiptap/extensions'
import { EditorContent, useEditor } from '@tiptap/react'
import { type ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Button } from '../../../shared/ui/button.tsx'
import {
  type InsertHandle,
  InsertTools,
  type IssueInsert,
} from '../../../shared/writing/insert/insert-tools.tsx'
import { takeImages } from '../../../shared/writing/insert/take-images.ts'
import { useImages } from '../../../shared/writing/insert/use-images.ts'
import { createSlashMenu } from '../../../shared/writing/menu/slash-menu.ts'
import type { IssueContext } from '../../issue/data/issue-context.ts'
import { documentQuery, type OpenDocument, uploadImage } from '../documents-query.ts'
import { documentExtensions } from './blocks/extensions.ts'
import { IssueBlockContext } from './blocks/issue-block.tsx'
import { DocumentStatus } from './document-status.tsx'
import { IssueTools } from './insert/issue-tools.tsx'
import type { Draft } from './saving/document-saver.ts'
import { useDocumentSaver } from './saving/use-document-saver.ts'

const readContent = (editor: Editor): Draft['content'] => ({
  ...editor.getJSON(),
  type: 'doc',
})

type DocumentEditorProps = {
  documentId: string
  projectId: string | null
  context: IssueContext
  actions?: ReactNode
  page?: { statusSlot: Element | null; above: ReactNode; below: ReactNode }
}

export function DocumentEditor(props: DocumentEditorProps) {
  const { documentId, projectId, context, actions, page } = props
  const { data: document } = useSuspenseQuery(documentQuery(documentId))
  const { saver, state } = useDocumentSaver(document)
  const [title, setTitle] = useState(document.title)
  const titleNow = useRef(title)
  const [isNew] = useState(document.version === 1 && document.title === '')
  const tools = useRef<InsertHandle>(null)
  const issueTools = useRef<IssueInsert>(null)
  const { addImages, isAdding, problem } = useImages((file) => uploadImage(documentId, file))
  const client = useQueryClient()
  const [extensions] = useState(() => [
    ...documentExtensions,
    Placeholder.configure({ placeholder: 'Write something, or type / to add something.' }),
    createSlashMenu((...choice) => tools.current?.choose(...choice), true),
  ])

  const editor = useEditor({
    extensions,
    content: document.content,
    editorProps: {
      attributes: { class: 'prose min-h-60 pb-24', 'aria-label': 'Doc text' },
      ...takeImages((files, position) => void addImages(editor, files, position)),
    },
    onUpdate: ({ editor: current }) =>
      saver.change({ title: titleNow.current, content: readContent(current) }),
  })

  useEffect(() => {
    if (state !== 'saved' || !saver.isBehind(document.version)) return
    showVersion(document)
  })

  function showVersion(latest: OpenDocument) {
    editor.commands.setContent(latest.content, { emitUpdate: false })
    titleNow.current = latest.title
    setTitle(latest.title)
    saver.accept(latest.version)
  }

  function changeTitle(text: string) {
    titleNow.current = text
    setTitle(text)
    saver.change({ title: text, content: readContent(editor) })
  }

  const focusNew = useCallback(
    (field: HTMLTextAreaElement | null) => {
      if (isNew) field?.focus()
    },
    [isNew],
  )

  const loadLatest = () => client.fetchQuery(documentQuery(documentId))

  const status = <DocumentStatus documentId={documentId} state={state} />

  return (
    <article className={`mx-auto px-5 ${page ? 'max-w-[740px]' : 'max-w-[720px] pt-5'}`}>
      {page ? (
        <>
          {page.statusSlot && createPortal(status, page.statusSlot)}
          {page.above}
        </>
      ) : (
        <div className="mb-8 flex flex-wrap items-center justify-between gap-2">
          {actions}
          {status}
        </div>
      )}
      {isAdding && (
        <p role="status" className="mb-4 font-normal text-ink-soft">
          Adding your image…
        </p>
      )}
      {problem && (
        <p role="alert" className="mb-4 text-danger">
          {problem}
        </p>
      )}
      {state === 'conflict' && (
        <div
          role="alert"
          className="mb-6 flex flex-wrap items-center gap-2 rounded-[10px] border border-line-strong bg-raised p-3 pl-4"
        >
          <p className="min-w-52 flex-1">Someone else changed this doc while you were writing.</p>
          <Button onClick={async () => showVersion(await loadLatest())}>Use theirs</Button>
          <Button onClick={async () => saver.overwrite((await loadLatest()).version)}>
            Keep mine
          </Button>
        </div>
      )}
      <textarea
        ref={focusNew}
        rows={1}
        aria-label="Title"
        placeholder="Untitled"
        value={title}
        maxLength={200}
        onChange={(event) => changeTitle(event.target.value.replace(/\n/g, ' '))}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
          event.preventDefault()
          editor.commands.focus('start')
        }}
        className={`block w-full field-sizing-content resize-none bg-transparent outline-none placeholder:text-ink-muted ${page ? 'text-[44px] leading-[52px] font-bold tracking-[-0.03em] @max-xl:text-[32px] @max-xl:leading-10' : 'mb-5 text-title font-semibold'}`}
      />
      {page?.below}
      <IssueBlockContext value={{ projectId, context }}>
        <InsertTools
          ref={tools}
          editor={editor}
          issues={{
            start: (...place) => issueTools.current?.start(...place),
            find: (position) => issueTools.current?.find(position),
          }}
          onImages={(files, position) => void addImages(editor, files, position)}
        />
        <IssueTools ref={issueTools} editor={editor} projectId={projectId} context={context} />
        <EditorContent editor={editor} />
      </IssueBlockContext>
    </article>
  )
}
