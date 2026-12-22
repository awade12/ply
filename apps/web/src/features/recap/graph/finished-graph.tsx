import { motion, useReducedMotion } from 'motion/react'
import { gentle } from '../../../shared/motion/transitions.ts'
import type { RecapWeek } from '../data/recap-query.ts'
import { GraphFrame } from './graph-frame.tsx'

export function FinishedGraph({ weeks, openWeek }: { weeks: RecapWeek[]; openWeek: string }) {
  const isStill = useReducedMotion()
  return (
    <GraphFrame
      title="Finished each week"
      note="Issues marked as done, Monday to Sunday."
      weeks={weeks}
      openWeek={openWeek}
      read={({ doneCount }) => doneCount}
      describe={String}
      unit="finished"
    >
      {({ top, shownWeek }) => (
        <div className="absolute inset-0 flex items-end">
          {weeks.map(({ week, doneCount }, index) => (
            <div key={week} className="flex h-full min-w-0 flex-1 items-end justify-center">
              <motion.div
                initial={{ height: isStill ? `${(doneCount / top) * 100}%` : 0 }}
                animate={{ height: `${(doneCount / top) * 100}%` }}
                transition={isStill ? { duration: 0 } : { ...gentle, delay: index * 0.025 }}
                className={`w-1/2 max-w-6 rounded-t transition-colors ${barColor(week, openWeek, shownWeek)}`}
              />
            </div>
          ))}
        </div>
      )}
    </GraphFrame>
  )
}

function barColor(week: string, openWeek: string, shownWeek: string) {
  if (week === openWeek) return 'bg-accent'
  return week === shownWeek ? 'bg-ink-muted' : 'bg-bar'
}
