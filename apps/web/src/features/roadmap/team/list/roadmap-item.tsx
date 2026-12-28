import { Link } from '@tanstack/react-router'
import type { RoadmapStage } from '@tracker/contract'
import { motion } from 'motion/react'
import { gentle } from '../../../../shared/motion/transitions.ts'
import { Avatar } from '../../../../shared/ui/avatar.tsx'
import { findTeamOf, type IssueContext } from '../../../issue/data/issue-context.ts'
import type { Issue } from '../../../issue/data/issue-queries.ts'
import { StatusMark } from '../../../issue/marks/status-mark.tsx'
import { describeCounts } from '../../../issue/sub-issue/sub-issue-counts.tsx'
import { isWaiting } from '../../../issue/wait/use-waits.ts'
import { shortenName } from '../../../person/describe-person.ts'
import { HideButton } from './hide-button.tsx'

type RoadmapItemProps = {
  issue: Issue
  stage: RoadmapStage
  context: IssueContext
  onHide: () => void
}

const titleLooks: Record<RoadmapStage, string> = {
  now: 'text-[15px] leading-6',
  next: 'text-sm leading-6',
  later: 'text-sm leading-6 font-normal text-ink-soft',
  shipped: 'text-sm leading-6 font-normal text-ink-soft',
}

export function RoadmapItem({ issue, stage, context, onHide }: RoadmapItemProps) {
  const { workspace, userId } = context
  const holder = workspace.people.find(({ id }) => id === issue.holderId)
  const isYours = holder?.id === userId && !isWaiting(issue)
  const { subIssueCounts } = issue
  const title = issue.roadmapTitle ?? issue.title
  return (
    <motion.li
      layout="position"
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={gentle}
      className="group/item relative rounded-lg transition-colors focus-within:bg-selected hover:bg-selected"
    >
      <Link
        to="/$workspace/$team/$number"
        params={{
          workspace: workspace.slug,
          team: findTeamOf(context, issue).code,
          number: String(issue.number),
        }}
        className="flex gap-3 py-2 pr-11 pl-3 outline-none"
      >
        <span className="flex h-6 items-center">
          <StatusMark status={issue.status} />
        </span>
        <span className="min-w-0">
          <span className={`block wrap-anywhere ${titleLooks[stage]}`}>{title}</span>
          {stage === 'now' && issue.roadmapText && (
            <span className="mt-0.5 block font-normal wrap-anywhere text-ink-muted">
              {issue.roadmapText}
            </span>
          )}
          {stage === 'now' && (holder || subIssueCounts.issueCount > 0) && (
            <span className="mt-2 flex items-center gap-2 text-xs font-normal text-ink-muted">
              {holder && <Avatar person={holder} />}
              {holder && (
                <span className={`min-w-0 truncate ${isYours ? 'text-accent' : ''}`}>
                  {isYours ? 'Your move' : shortenName(holder)}
                </span>
              )}
              {subIssueCounts.issueCount > 0 && (
                <span className={`shrink-0 ${holder ? 'ml-2' : ''}`}>
                  {describeCounts(subIssueCounts)}
                </span>
              )}
            </span>
          )}
        </span>
      </Link>
      <HideButton title={title} onHide={onHide} />
    </motion.li>
  )
}
