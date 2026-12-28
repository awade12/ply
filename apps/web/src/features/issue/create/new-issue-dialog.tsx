import { useRef } from 'react'
import { DialogWindow } from '../../../shared/window/dialog-window.tsx'
import type { IssueContext } from '../data/issue-context.ts'
import type { CreatedIssue } from '../data/issue-queries.ts'
import { type IssueStart, NewIssueForm } from './new-issue-form.tsx'

type NewIssueDialogProps = {
  context: IssueContext
  start?: IssueStart
  onClose: () => void
  onCreated?: (issue: CreatedIssue) => void
}

export function NewIssueDialog({ context, start, onClose, onCreated }: NewIssueDialogProps) {
  const titleField = useRef<HTMLTextAreaElement>(null)
  return (
    <DialogWindow
      title={start?.parentId ? 'New sub-issue' : 'New issue'}
      isOpen={Boolean(start)}
      onClose={onClose}
      firstField={titleField}
    >
      {start && (
        <NewIssueForm
          titleField={titleField}
          context={context}
          start={start}
          onCreated={(issue) => {
            onCreated?.(issue)
            onClose()
          }}
        />
      )}
    </DialogWindow>
  )
}
