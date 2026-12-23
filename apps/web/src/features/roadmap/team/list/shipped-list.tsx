import { Link } from '@tanstack/react-router'
import { formatDay } from '../../../../shared/date/days.ts'
import { findTeamOf, type IssueContext } from '../../../issue/data/issue-context.ts'
import type { Issue } from '../../../issue/data/issue-queries.ts'
import { StatusMark } from '../../../issue/marks/status-mark.tsx'
import { HideButton } from './hide-button.tsx'

type ShippedListProps = {
  issues: Issue[]
  context: IssueContext
  onHide: (issueId: string) => void
}

export function ShippedList({ issues, context, onHide }: ShippedListProps) {
  return (
    <section aria-label="Shipped">
      <h2 className="mb-2 font-display text-xl font-semibold tracking-tight">Shipped</h2>
      <ul className="-mx-3 grid gap-x-10 @3xl:grid-cols-2">
        {issues.map((issue) => {
          const title = issue.roadmapTitle ?? issue.title
          return (
            <li
              key={issue.id}
              className="group/item relative min-w-0 rounded-lg transition-colors focus-within:bg-selected hover:bg-selected"
            >
              <Link
                to="/$workspace/$team/$number"
                params={{
                  workspace: context.workspace.slug,
                  team: findTeamOf(context, issue).code,
                  number: String(issue.number),
                }}
                className="flex h-10 items-center gap-3 pr-11 pl-3 text-sm font-normal text-ink-soft outline-none"
              >
                <StatusMark status="done" />
                <span className="min-w-0 truncate">{title}</span>
                {issue.finishedAt && (
                  <span className="shrink-0 text-ui text-ink-muted">
                    {formatDay(new Date(issue.finishedAt))}
                  </span>
                )}
              </Link>
              <HideButton title={title} onHide={() => onHide(issue.id)} />
            </li>
          )
        })}
      </ul>
    </section>
  )
}
