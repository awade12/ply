import type { Issue } from '@tracker/client'
import { useChangeIssue } from '../../../shared/data/use-change-issue.ts'
import { EditableField } from '../../../shared/text/editable-field.tsx'

const maxTitle = 200

type IssueTitleProps = { issue: Issue; onWriting: (isWriting: boolean) => void }

export function IssueTitle({ issue, onWriting }: IssueTitleProps) {
  const change = useChangeIssue()
  return (
    <EditableField
      label="Title"
      isRequired
      maxLength={maxTitle}
      value={issue.title}
      onSave={(title) => change.mutate({ issueId: issue.id, change: { title } })}
      onWriting={onWriting}
      className="font-title text-[28px] leading-[34px] font-semibold tracking-[-0.56px] text-ink"
    />
  )
}
