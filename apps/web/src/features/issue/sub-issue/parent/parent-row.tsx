import { useState } from 'react'
import { PanelButton } from '../../../../shared/panel/panel-row.tsx'
import { Icon } from '../../../../shared/ui/icon.tsx'
import type { IssueContext } from '../../data/issue-context.ts'
import type { Issue } from '../../data/issue-queries.ts'
import { useChangeIssue } from '../../data/use-change-issue.ts'
import { ParentDialog } from './parent-dialog.tsx'

export function ParentRow({ issue, context }: { issue: Issue; context: IssueContext }) {
  const [isOpen, setIsOpen] = useState(false)
  const change = useChangeIssue()
  return (
    <>
      <PanelButton
        label="Part of"
        mark={<Icon name="under" className="text-ink-soft" />}
        onClick={() => setIsOpen(true)}
      >
        {issue.parentTitle ?? 'Nothing'}
      </PanelButton>
      <ParentDialog
        issues={[issue]}
        context={context}
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        onChoose={(parentId) => change.mutate({ issueId: issue.id, change: { parentId } })}
      />
      {change.error && (
        <p role="alert" className="text-danger">
          {change.error.message}
        </p>
      )}
    </>
  )
}
