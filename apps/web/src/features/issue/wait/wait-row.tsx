import { useState } from 'react'
import { PanelButton } from '../../../shared/panel/panel-row.tsx'
import { Icon } from '../../../shared/ui/icon.tsx'
import type { IssueContext } from '../data/issue-context.ts'
import type { Issue } from '../data/issue-queries.ts'
import { IssuePicker } from '../pick/issue-picker.tsx'
import { describeBlockers, useWaits } from './use-waits.ts'

export function WaitRow({ issue, context }: { issue: Issue; context: IssueContext }) {
  const [isOpen, setIsOpen] = useState(false)
  const { error, canWaitOn, waitOn, stopRows } = useWaits(issue)
  return (
    <>
      <PanelButton
        label="Waiting on"
        mark={<Icon name="wait" className="text-ink-soft" />}
        onClick={() => setIsOpen(true)}
      >
        {describeBlockers(issue)}
      </PanelButton>
      <IssuePicker
        title="What has to be done first?"
        teamId={issue.teamId}
        context={context}
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        extraRows={stopRows}
        canChoose={canWaitOn}
        onChoose={waitOn}
      />
      {error && (
        <p role="alert" className="text-danger">
          {error.message}
        </p>
      )}
    </>
  )
}
