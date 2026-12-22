import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import type { Editor } from '@tiptap/core'
import { Placeholder } from '@tiptap/extensions'
import { EditorContent, useEditor } from '@tiptap/react'
import { type ReactNode, useEffect, useRef, useState } from 'react'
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
import { IssueTools } from './insert/issue-tools.tsx'
import type { Draft } from './saving/document-saver.ts'
import { useDocumentSaver } from './saving/use-document-saver.ts'

const stateLabels = { saving: 'Saving…', failed: 'Not saved. Trying again…' }

const readContent = (editor: Editor): Draft['content'] => ({
  ...editor.getJSON(),
  type: 'doc',
})

type DocumentEditorProps = {
  documentId: string
  projectId: string | null
  context: IssueContext
  actions: ReactNode
}

export function DocumentEditor(props: DocumentEditorProps) {
  const { documentId, projectId, context, actions } = props
  const { data: document } = useSuspenseQuery(documentQuery(documentId))
  const { saver, state } = useDocumentSaver(document)
  const [title, setTitle] = useState(document.title)
  const titleNow = useRef(title)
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

  const loadLatest = () => client.fetchQuery(documentQuery(documentId))

  return (
    <article className="mx-auto max-w-[720px] px-5 pt-5">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-2">
        {actions}
        {(state === 'saving' || state === 'failed') && (
          <span role="status" className="flex h-8 items-center font-normal text-ink-muted">
            {stateLabels[state]}
          </span>
        )}
        {state === 'saved' && (
          <Link
            to="."
            search={{ doc: documentId, view: 'history' }}
            title="See the history"
            aria-label="Saved. See the history"
            className="flex h-8 items-center rounded-[7px] px-2.5 font-normal text-ink-muted transition-colors hover:bg-selected hover:text-ink"
          >
            Saved
          </Link>
        )}
      </div>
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
      <input
        aria-label="Title"
        placeholder="Untitled"
        value={title}
        maxLength={200}
        onChange={(event) => changeTitle(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
          event.preventDefault()
          editor.commands.focus('start')
        }}
        className="mb-5 w-full bg-transparent text-title font-semibold outline-none placeholder:text-ink-muted"
      />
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
