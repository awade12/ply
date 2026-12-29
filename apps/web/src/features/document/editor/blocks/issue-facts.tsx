import { Avatar } from '../../../../shared/ui/avatar.tsx'
import { describeHolder } from '../../../issue/data/describe-holder.ts'
import { findTeamOf, type IssueContext } from '../../../issue/data/issue-context.ts'
import type { Issue } from '../../../issue/data/issue-queries.ts'
import { StatusMark } from '../../../issue/marks/status-mark.tsx'

export function IssueFacts({ issue, context }: { issue: Issue; context: IssueContext }) {
  const { workspace, userId } = context
  const { code, stuckAfterDays } = findTeamOf(context, issue)
  const holder = workspace.people.find(({ id }) => id === issue.holderId)
  const { text, tone } = describeHolder(issue, { holder, userId, stuckAfterDays })
  return (
    <>
      <StatusMark status={issue.status} />
      <span className="shrink-0 font-normal text-ink-muted">
        {code}-{issue.number}
      </span>
      <span className="min-w-0 flex-1 truncate">{issue.title}</span>
      <span className={`max-w-2/5 shrink-0 truncate text-xs ${tone}`}>{text}</span>
      <Avatar person={holder} />
    </>
  )
}
