import type { RoadmapStage } from '@tracker/contract'
import { AnimatePresence } from 'motion/react'
import type { IssueContext } from '../../../issue/data/issue-context.ts'
import type { Issue } from '../../../issue/data/issue-queries.ts'
import { stageNames } from '../../data/arrange-roadmap.ts'
import { RoadmapItem } from './roadmap-item.tsx'

type StageColumnProps = {
  stage: Exclude<RoadmapStage, 'shipped'>
  issues: Issue[]
  context: IssueContext
  onHide: (issueId: string) => void
}

export function StageColumn({ stage, issues, context, onHide }: StageColumnProps) {
  return (
    <section aria-label={stageNames[stage]} className="min-w-0">
      <h2 className="mb-2 flex items-baseline gap-2.5 font-display text-xl font-semibold tracking-tight">
        {stageNames[stage]}
        <span className="font-normal text-ink-muted">{issues.length}</span>
      </h2>
      <ul className="-mx-3 flex flex-col gap-0.5">
        <AnimatePresence initial={false} mode="popLayout">
          {issues.map((issue) => (
            <RoadmapItem
              key={issue.id}
              issue={issue}
              stage={stage}
              context={context}
              onHide={() => onHide(issue.id)}
            />
          ))}
        </AnimatePresence>
      </ul>
      {issues.length === 0 && <p className="py-2 font-normal text-ink-muted">Nothing here now.</p>}
    </section>
  )
}
