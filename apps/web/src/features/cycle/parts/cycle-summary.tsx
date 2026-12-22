import { countDaysUntil } from '../../../shared/date/days.ts'
import { ProgressBlocks } from '../../../shared/progress/progress-blocks.tsx'
import type { Issue } from '../../issue/data/issue-queries.ts'
import { type Cycle, describeDates } from '../cycles-query.ts'
import { FinishCycle } from './finish-cycle.tsx'

function describeTimeLeft(endsOn: string) {
  const days = countDaysUntil(endsOn)
  if (days === 0) return { text: 'Last day', tone: 'text-ink' }
  if (days > 0) return { text: `${days} ${days === 1 ? 'day' : 'days'} left`, tone: 'text-ink' }
  const over = Math.abs(days)
  return { text: `${over} ${over === 1 ? 'day' : 'days'} over`, tone: 'text-stuck' }
}

export function CycleSummary({ cycle, issues }: { cycle: Cycle; issues: Issue[] }) {
  const doneCount = issues.filter(({ status }) => status === 'done').length
  const activeCount = issues.filter(({ status }) => status.startsWith('in-')).length
  const { text, tone } = describeTimeLeft(cycle.endsOn)
  return (
    <section className="shrink-0 px-5 pt-6 pb-5">
      <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-3">
        <div className="min-w-0 flex-1">
          <p className="text-xl leading-7 font-semibold tracking-tight">
            <span className={tone}>{text}</span>
          </p>
          <p className="font-normal text-ink-soft">{describeDates(cycle)}</p>
        </div>
        <FinishCycle cycle={cycle} leftoverCount={issues.length - doneCount} />
      </div>
      <ProgressBlocks doneCount={doneCount} activeCount={activeCount} issueCount={issues.length} />
    </section>
  )
}
