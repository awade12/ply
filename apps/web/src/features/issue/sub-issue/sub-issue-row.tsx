import { Link } from '@tanstack/react-router'
import { UnfoldItem } from '../../../shared/motion/unfold-item.tsx'
import { ChoiceMenu } from '../../../shared/ui/choice-menu.tsx'
import { findTeamOf, type IssueContext } from '../data/issue-context.ts'
import type { Issue } from '../data/issue-queries.ts'
import { useChangeIssue } from '../data/use-change-issue.ts'
import { DueText } from '../due/due-text.tsx'
import { HolderMenu } from '../list/holder-menu.tsx'
import { statusChoices } from '../marks/choices.tsx'
import { StatusMark, statusLabels } from '../marks/status-mark.tsx'

export function SubIssueRow({ issue, context }: { issue: Issue; context: IssueContext }) {
  const change = useChangeIssue()
  const { code } = findTeamOf(context, issue)
  return (
    <UnfoldItem>
      <div className="flex min-h-9 items-center gap-2.5 rounded-[7px] px-3 transition-colors hover:bg-selected @max-2xl:flex-wrap @max-2xl:gap-y-0.5 @max-2xl:py-2">
        <ChoiceMenu
          selected={issue.status}
          choices={statusChoices}
          onChoose={(status) => change.mutate({ issueId: issue.id, change: { status } })}
          trigger={
            <button
              type="button"
              aria-label={`Change status, now ${statusLabels[issue.status]}`}
              className="rounded-full transition-transform hover:scale-115"
            >
              <StatusMark status={issue.status} />
            </button>
          }
        />
        <span className="w-18 shrink-0 whitespace-nowrap font-normal text-ink-muted tabular-nums @max-2xl:order-1 @max-2xl:ml-6.5 @max-2xl:flex-1">
          {code}-{issue.number}
        </span>
        <Link
          to="/$workspace/$team/$number"
          params={{
            workspace: context.workspace.slug,
            team: code,
            number: String(issue.number),
          }}
          className={`min-w-0 flex-1 truncate leading-9 @max-2xl:basis-4/5 @max-2xl:leading-6 ${issue.status === 'done' ? 'text-ink-soft' : ''}`}
        >
          {issue.title}
        </Link>
        <span className="@max-2xl:order-1">
          <DueText issue={issue} />
        </span>
        <HolderMenu
          issue={issue}
          context={context}
          onPass={(holderId) => change.mutate({ issueId: issue.id, change: { holderId } })}
        />
      </div>
    </UnfoldItem>
  )
}
