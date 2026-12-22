import { type IssueStatus, issueStatuses } from '@tracker/contract'
import { AnimatePresence, LayoutGroup, motion } from 'motion/react'
import { Button } from '../../../shared/ui/button.tsx'
import { Icon } from '../../../shared/ui/icon.tsx'
import type { IssueContext } from '../data/issue-context.ts'
import type { Issue } from '../data/issue-queries.ts'
import { StatusMark, statusLabels } from '../marks/status-mark.tsx'
import { IssueRow } from './issue-row.tsx'

type IssueListProps = {
  issues: Issue[]
  context: IssueContext
  onCreate: (status: IssueStatus) => void
}

export function IssueList({ issues, context, onCreate }: IssueListProps) {
  const groups = issueStatuses
    .map((status) => ({ status, issues: issues.filter((issue) => issue.status === status) }))
    .filter((group) => group.issues.length > 0)

  return (
    <LayoutGroup>
      <AnimatePresence initial={false}>
        {groups.map((group) => (
          <motion.section
            key={group.status}
            layout="position"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            aria-label={statusLabels[group.status]}
          >
            <h2 className="flex h-9 items-center gap-2.5 bg-raised px-5">
              <StatusMark status={group.status} />
              {statusLabels[group.status]}
              <span className="font-normal text-ink-muted">{group.issues.length}</span>
              <Button
                look="bare"
                size="icon"
                className="-mr-2 ml-auto"
                aria-label={`New issue in ${statusLabels[group.status]}`}
                onClick={() => onCreate(group.status)}
              >
                <Icon name="plus" />
              </Button>
            </h2>
            <ul>
              <AnimatePresence initial={false}>
                {group.issues.map((issue) => (
                  <IssueRow key={issue.id} issue={issue} context={context} />
                ))}
              </AnimatePresence>
            </ul>
          </motion.section>
        ))}
      </AnimatePresence>
    </LayoutGroup>
  )
}
