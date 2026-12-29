import { useSortable } from '@dnd-kit/react/sortable'
import { Link } from '@tanstack/react-router'
import type { IssueStatus } from '@tracker/contract'
import { formatDay } from '../../../shared/date/days.ts'
import { Avatar } from '../../../shared/ui/avatar.tsx'
import { describeHolder } from '../data/describe-holder.ts'
import { findTeamOf, type IssueContext } from '../data/issue-context.ts'
import type { Issue } from '../data/issue-queries.ts'
import { DueText } from '../due/due-text.tsx'
import { LabelNames } from '../label/label-mark.tsx'
import { PriorityMark } from '../marks/priority-mark.tsx'
import { SelectButton } from '../select/select-button.tsx'
import { useSelection } from '../select/selection-context.tsx'
import { SubIssueCounts } from '../sub-issue/sub-issue-counts.tsx'
import { describeBlockers, isWaiting } from '../wait/use-waits.ts'

const settle = { duration: 220, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1)' }

type IssueCardProps = {
  issue: Issue
  index: number
  column: IssueStatus
  context: IssueContext
}

export function IssueCard({ issue, index, column, context }: IssueCardProps) {
  const { ref, isDragging } = useSortable({
    id: issue.id,
    index,
    group: column,
    type: 'issue',
    accept: 'issue',
    transition: settle,
  })
  const { isSelected } = useSelection()
  const restingLook =
    column === 'done'
      ? 'border-transparent hover:bg-raised'
      : 'border-line bg-popup hover:border-line-strong'
  const look = isSelected(issue.id) ? 'border-ink-muted bg-chip' : restingLook
  return (
    <li
      ref={ref}
      data-issue={issue.id}
      className={`group/issue cursor-grab rounded-[9px] border ${isDragging ? 'border-line-strong bg-chip shadow-2xl shadow-black/60' : look}`}
    >
      <CardBody issue={issue} context={context} />
    </li>
  )
}

function CardBody({ issue, context }: { issue: Issue; context: IssueContext }) {
  const { workspace, userId } = context
  const { code, stuckAfterDays } = findTeamOf(context, issue)
  const holder = workspace.people.find(({ id }) => id === issue.holderId)
  const { text, tone } = describeHolder(issue, { holder, userId, stuckAfterDays })
  const isDone = issue.status === 'done'
  const hasDetails = issue.priority !== 'none' || issue.labelIds.length > 0 || issue.dueOn
  const doneText = issue.finishedAt && formatDay(new Date(issue.finishedAt))
  return (
    <article className="p-3">
      <p className="flex items-center gap-2 text-xs leading-5">
        <span className="font-normal text-ink-muted tabular-nums">
          {code}-{issue.number}
        </span>
        <SelectButton issue={issue} />
        <span className={`ml-auto truncate ${isDone ? 'font-normal text-ink-muted' : tone}`}>
          {isDone ? doneText : text}
        </span>
        <Avatar person={holder} />
      </p>
      <Link
        to="/$workspace/$team/$number"
        params={{ workspace: workspace.slug, team: code, number: String(issue.number) }}
        draggable={false}
        className={`mt-1 block wrap-anywhere ${isDone ? 'text-ink-soft' : ''}`}
      >
        {issue.title}
      </Link>
      {isWaiting(issue) && (
        <p className="mt-1 truncate text-xs leading-5 font-normal text-ink-muted">
          After {describeBlockers(issue)}
        </p>
      )}
      {issue.subIssueCounts.issueCount > 0 && (
        <div className="mt-2">
          <SubIssueCounts counts={issue.subIssueCounts} />
        </div>
      )}
      {!isDone && hasDetails && (
        <div className="mt-2 flex min-h-4 flex-wrap items-center gap-x-2.5 gap-y-1.5">
          {issue.priority !== 'none' && <PriorityMark priority={issue.priority} />}
          <LabelNames workspace={workspace} labelIds={issue.labelIds} limit={2} />
          <span className="ml-auto flex">
            <DueText issue={issue} />
          </span>
        </div>
      )}
    </article>
  )
}
