import type { Issue } from '@tracker/client'
import { useRef } from 'react'
import {
  MarkdownEditor,
  type MarkdownHandle,
} from '../../../../shared/writing/markdown/markdown-editor.tsx'
import { uploadIssueImage } from '../../data/issue-queries.ts'
import { useSavedText } from './use-saved-text.ts'

export function IssueDescription({ issue }: { issue: Issue }) {
  const editor = useRef<MarkdownHandle>(null)
  const { write, save, error } = useSavedText(issue, editor)
  return (
    <>
      <MarkdownEditor
        ref={editor}
        label="Description"
        placeholder="Add details, or type / for lists, images and more"
        startText={issue.description}
        uploadImage={(file) => uploadIssueImage(issue.teamId, file)}
        onChange={write}
        onBlur={save}
        onSubmit={save}
        className="min-h-12 py-1"
      />
      {error && (
        <p role="alert" className="text-danger">
          {error.message}
        </p>
      )}
    </>
  )
}
