import {
  type Cycle,
  countProgress,
  describeDates,
  describeTimeLeft,
  type Issue,
} from '@tracker/client'
import { ProgressBlocks } from '../../../shared/progress/progress-blocks.tsx'
import { FinishCycle } from './finish-cycle.tsx'

export function CycleSummary({ cycle, issues }: { cycle: Cycle; issues: Issue[] }) {
  const progress = countProgress(issues)
  const { text, isOver } = describeTimeLeft(cycle)
  return (
    <section className="shrink-0 px-5 pt-6 pb-5">
      <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-3">
        <div className="min-w-0 flex-1">
          <p className="text-xl leading-7 font-semibold tracking-tight">
            <span className={isOver ? 'text-stuck' : 'text-ink'}>{text}</span>
          </p>
          <p className="font-normal text-ink-soft">{describeDates(cycle)}</p>
        </div>
        <FinishCycle cycle={cycle} leftoverCount={progress.issueCount - progress.doneCount} />
      </div>
      <ProgressBlocks {...progress} />
    </section>
  )
}
