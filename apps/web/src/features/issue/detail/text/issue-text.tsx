import { EditableText } from '../../../../shared/text/editable-text.tsx'
import type { Issue } from '../../data/issue-queries.ts'
import { useChangeIssue } from '../../data/use-change-issue.ts'
import { IssueDescription } from './issue-description.tsx'

export function IssueText({ issue }: { issue: Issue }) {
  const change = useChangeIssue()
  return (
    <div className="flex flex-col gap-2">
      <EditableText
        label="Title"
        value={issue.title}
        maxLength={200}
        isRequired
        onSave={(title) => change.mutate({ issueId: issue.id, change: { title } })}
        className="text-2xl leading-8 font-semibold tracking-[-0.02em]"
      />
      {change.error && (
        <p role="alert" className="text-danger">
          {change.error.message}
        </p>
      )}
      <IssueDescription key={issue.id} issue={issue} />
    </div>
  )
}
