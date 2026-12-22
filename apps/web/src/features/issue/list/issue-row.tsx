import { Link } from '@tanstack/react-router'
import { motion } from 'motion/react'
import { ChoiceMenu } from '../../../shared/ui/choice-menu.tsx'
import { ProjectTag } from '../../project/project-tag.tsx'
import { findTeamOf, type IssueContext } from '../data/issue-context.ts'
import type { Issue } from '../data/issue-queries.ts'
import { useChangeIssue } from '../data/use-change-issue.ts'
import { DueText } from '../due/due-text.tsx'
import { LabelNames } from '../label/label-mark.tsx'
import { statusChoices } from '../marks/choices.tsx'
import { PriorityMark } from '../marks/priority-mark.tsx'
import { StatusMark, statusLabels } from '../marks/status-mark.tsx'
import { SelectButton } from '../select/select-button.tsx'
import { useSelection } from '../select/selection-context.tsx'
import { describeCounts } from '../sub-issue/sub-issue-counts.tsx'
import { describeBlockers, isWaiting } from '../wait/use-waits.ts'
import { HolderMenu } from './holder-menu.tsx'

export function IssueRow({ issue, context }: { issue: Issue; context: IssueContext }) {
  const change = useChangeIssue()
  const { isSelected } = useSelection()
  const { workspace } = context
  const { code } = findTeamOf(context, issue)
  const { parentTitle, subIssueCounts } = issue
  const progress = subIssueCounts.issueCount > 0 ? describeCounts(subIssueCounts) : null
  const place = parentTitle ? `in ${parentTitle}` : progress
  const note = isWaiting(issue) ? `after ${describeBlockers(issue)}` : place
  return (
    <motion.li
      layout="position"
      layoutId={issue.id}
      data-issue={issue.id}
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className={`group/issue flex min-h-10 items-center gap-2.5 px-5 @max-2xl:flex-wrap @max-2xl:gap-y-1 @max-2xl:py-2.5 ${isSelected(issue.id) ? 'bg-selected' : 'hover:bg-popup'}`}
    >
      <span className="flex @max-2xl:order-1">
        <SelectButton issue={issue}>
          <PriorityMark priority={issue.priority} />
        </SelectButton>
      </span>
      <span className="w-18 shrink-0 whitespace-nowrap font-normal @max-2xl:order-1 @max-2xl:flex-1 text-ink-muted tabular-nums">
        {code}-{issue.number}
      </span>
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
      <Link
        to="/$workspace/$team/$number"
        params={{ workspace: workspace.slug, team: code, number: String(issue.number) }}
        className="flex min-w-0 flex-1 gap-2.5 leading-10 @max-2xl:basis-4/5 @max-2xl:leading-[18px]"
      >
        <span className="truncate">{issue.title}</span>
        {note && (
          <span className="max-w-1/2 shrink-0 truncate font-normal text-ink-muted @max-3xl:hidden">
            {note}
          </span>
        )}
      </Link>
      <span className="flex shrink-0 items-center gap-3 @max-5xl:hidden">
        <LabelNames workspace={workspace} labelIds={issue.labelIds} limit={2} />
      </span>
      <span className="flex w-21 shrink-0 justify-end @max-2xl:order-1 @max-2xl:w-auto @max-2xl:empty:hidden">
        <DueText issue={issue} />
      </span>
      <span className="ml-2 w-27 shrink-0 @max-3xl:hidden">
        <ProjectTag workspace={workspace} projectId={issue.projectId} />
      </span>
      <HolderMenu
        issue={issue}
        context={context}
        onPass={(holderId) => change.mutate({ issueId: issue.id, change: { holderId } })}
      />
    </motion.li>
  )
}
