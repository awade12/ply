import { AnimatePresence } from 'motion/react'
import { useRef, useState } from 'react'
import { UnfoldItem } from '../../../shared/motion/unfold-item.tsx'
import { Icon } from '../../../shared/ui/icon.tsx'
import type { IssueContext } from '../data/issue-context.ts'
import type { Issue } from '../data/issue-queries.ts'
import { AddSubIssue } from './add-sub-issue.tsx'
import { countSubIssues, SubIssueCounts } from './sub-issue-counts.tsx'
import { SubIssueRow } from './sub-issue-row.tsx'

type SubIssueSectionProps = { parent: Issue; subIssues: Issue[]; context: IssueContext }

export function SubIssueSection({ parent, subIssues, context }: SubIssueSectionProps) {
  const [isAdding, setIsAdding] = useState(false)
  const addButton = useRef<HTMLButtonElement>(null)

  function stop() {
    setIsAdding(false)
    addButton.current?.focus()
  }

  return (
    <section aria-label="Sub-issues" className="mt-5">
      {subIssues.length > 0 && (
        <h2 className="mb-1.5 flex items-center gap-3 text-[15px] leading-6 font-semibold">
          Sub-issues
          <SubIssueCounts counts={countSubIssues(subIssues)} size="large" />
        </h2>
      )}
      <ul className="-mx-3">
        <AnimatePresence initial={false}>
          {subIssues.map((issue) => (
            <SubIssueRow key={issue.id} issue={issue} context={context} />
          ))}
          {isAdding && (
            <UnfoldItem key="adding">
              <AddSubIssue parent={parent} context={context} onStop={stop} />
            </UnfoldItem>
          )}
        </AnimatePresence>
      </ul>
      <button
        ref={addButton}
        type="button"
        aria-expanded={isAdding}
        onClick={() => setIsAdding(!isAdding)}
        className="-mx-3 flex h-9 items-center gap-2.5 rounded-[7px] px-3 text-ink-muted transition-colors hover:bg-selected hover:text-ink"
      >
        <Icon name="plus" className={`transition-transform ${isAdding ? 'rotate-45' : ''}`} />
        {isAdding ? 'Stop adding' : 'Add sub-issue'}
      </button>
    </section>
  )
}
