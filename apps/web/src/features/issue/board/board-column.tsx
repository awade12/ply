import { CollisionPriority } from '@dnd-kit/abstract'
import { useDroppable } from '@dnd-kit/react'
import type { IssueStatus } from '@tracker/contract'
import { Button } from '../../../shared/ui/button.tsx'
import { Icon } from '../../../shared/ui/icon.tsx'
import type { IssueContext } from '../data/issue-context.ts'
import type { Issue } from '../data/issue-queries.ts'
import { StatusMark, statusLabels } from '../marks/status-mark.tsx'
import { IssueCard } from './issue-card.tsx'

const maxDone = 20

type BoardColumnProps = {
  status: IssueStatus
  issues: Issue[]
  context: IssueContext
  onCreate: () => void
}

export function BoardColumn({ status, issues, context, onCreate }: BoardColumnProps) {
  const { ref, isDropTarget } = useDroppable({
    id: status,
    type: 'column',
    accept: 'issue',
    collisionPriority: CollisionPriority.Low,
  })
  const shown = status === 'done' ? issues.slice(0, maxDone) : issues
  const hiddenCount = issues.length - shown.length
  return (
    <section
      ref={ref}
      aria-label={statusLabels[status]}
      className={`flex w-[296px] min-w-[264px] shrink flex-col rounded-[10px] transition-colors ${isDropTarget ? 'bg-selected' : ''}`}
    >
      <h2 className="flex h-12 shrink-0 items-center gap-2.5 px-5">
        <StatusMark status={status} />
        {statusLabels[status]}
        <span className="font-normal text-ink-muted">{issues.length}</span>
        <Button
          look="bare"
          size="icon"
          className="-mr-2 ml-auto"
          aria-label={`New issue in ${statusLabels[status]}`}
          onClick={onCreate}
        >
          <Icon name="plus" />
        </Button>
      </h2>
      <ul className="flex min-h-24 flex-1 flex-col gap-2 scroll-fade overflow-y-auto px-2 pb-4">
        {shown.map((issue, index) => (
          <IssueCard key={issue.id} issue={issue} index={index} column={status} context={context} />
        ))}
        {hiddenCount > 0 && (
          <li className="px-3 py-2 font-normal text-ink-muted">
            {hiddenCount} more in the list view
          </li>
        )}
      </ul>
    </section>
  )
}
