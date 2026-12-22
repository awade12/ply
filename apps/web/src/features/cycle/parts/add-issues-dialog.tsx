import { useRef, useState } from 'react'
import { Icon } from '../../../shared/ui/icon.tsx'
import { DialogWindow } from '../../../shared/window/dialog-window.tsx'
import { findTeamOf, type IssueContext } from '../../issue/data/issue-context.ts'
import type { Issue } from '../../issue/data/issue-queries.ts'
import { useChangeIssue } from '../../issue/data/use-change-issue.ts'
import { PriorityMark } from '../../issue/marks/priority-mark.tsx'
import { StatusMark } from '../../issue/marks/status-mark.tsx'
import type { Cycle } from '../cycles-query.ts'

type AddIssuesDialogProps = {
  cycle: Cycle
  issues: Issue[]
  context: IssueContext
  isOpen: boolean
  onClose: () => void
}

export function AddIssuesDialog(props: AddIssuesDialogProps) {
  const { cycle, issues, context, isOpen, onClose } = props
  const [words, setWords] = useState('')
  const searchField = useRef<HTMLInputElement>(null)
  const change = useChangeIssue()
  const shown = issues.filter(
    ({ status, title }) =>
      status !== 'done' && title.toLowerCase().includes(words.trim().toLowerCase()),
  )

  return (
    <DialogWindow
      title={`Add issues to cycle ${cycle.number}`}
      isOpen={isOpen}
      onClose={onClose}
      firstField={searchField}
    >
      <input
        ref={searchField}
        aria-label="Find an issue"
        placeholder="Find an issue"
        value={words}
        onChange={(event) => setWords(event.target.value)}
        className="w-full border-b border-line-strong bg-transparent px-6 pb-4 text-[15px] outline-none placeholder:text-ink-muted"
      />
      <ul className="max-h-[50vh] overflow-y-auto p-2">
        {shown.map((issue) => {
          const isAdded = issue.cycleId === cycle.id
          return (
            <li key={issue.id}>
              <button
                type="button"
                aria-pressed={isAdded}
                onClick={() =>
                  change.mutate({
                    issueId: issue.id,
                    change: { cycleId: isAdded ? null : cycle.id },
                  })
                }
                className="flex min-h-10 w-full items-center gap-2.5 rounded-[8px] px-4 text-left transition-colors hover:bg-chip"
              >
                <PriorityMark priority={issue.priority} />
                <span className="w-16 shrink-0 font-normal text-ink-muted tabular-nums">
                  {findTeamOf(context, issue).code}-{issue.number}
                </span>
                <StatusMark status={issue.status} />
                <span className="min-w-0 flex-1 truncate">{issue.title}</span>
                <span className={isAdded ? 'text-ink' : 'text-ink-muted'}>
                  {isAdded ? <Icon name="check" /> : <Icon name="plus" />}
                </span>
              </button>
            </li>
          )
        })}
        {shown.length === 0 && (
          <li className="px-4 py-6 font-normal text-ink-muted">No open issues to add.</li>
        )}
      </ul>
    </DialogWindow>
  )
}
