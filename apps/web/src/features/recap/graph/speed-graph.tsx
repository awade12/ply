// A week without finished issues has no speed, so the line breaks there. A week on its own shows as a dot.
import { motion } from 'motion/react'
import { describeDuration } from '../data/describe-recap.ts'
import type { RecapWeek } from '../data/recap-query.ts'
import { GraphFrame } from './graph-frame.tsx'

type Point = { week: string; x: number; y: number }

function splitLines(weeks: RecapWeek[], top: number) {
  const lines: Point[][] = [[]]
  weeks.forEach(({ week, daysToFinish }, index) => {
    if (daysToFinish === null) lines.push([])
    else {
      const x = ((index + 0.5) / weeks.length) * 100
      lines.at(-1)?.push({ week, x, y: 100 - (daysToFinish / top) * 100 })
    }
  })
  return lines.filter((line) => line.length > 0)
}

const draw = (line: Point[]) => `M${line.map(({ x, y }) => `${x} ${y}`).join('L')}`

export function SpeedGraph({ weeks, openWeek }: { weeks: RecapWeek[]; openWeek: string }) {
  return (
    <GraphFrame
      title="Days to finish an issue"
      note="From the day it was added. Half took less, half took more."
      weeks={weeks}
      openWeek={openWeek}
      read={({ daysToFinish }) => daysToFinish}
      describe={describeDuration}
      unit="to finish"
    >
      {({ top, shownWeek }) => {
        const lines = splitLines(weeks, top)
        const dots = lines.flatMap((line) =>
          line.filter(({ week }) => week === shownWeek || line.length === 1),
        )
        return (
          <motion.div
            initial={{ clipPath: 'inset(-10px 100% -10px 0)' }}
            animate={{ clipPath: 'inset(-10px 0% -10px 0)' }}
            transition={{ duration: 0.6, ease: [0.3, 0, 0.1, 1] }}
            className="absolute inset-0"
          >
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              aria-hidden="true"
              className="size-full overflow-visible text-ink-soft"
            >
              {lines.map((line) => (
                <g key={line[0]?.week}>
                  <path
                    d={`${draw(line)}V100H${line[0]?.x}Z`}
                    fill="currentColor"
                    fillOpacity="0.07"
                  />
                  <path
                    d={draw(line)}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                  />
                </g>
              ))}
            </svg>
            {dots.map(({ week, x, y }) => (
              <span
                key={week}
                style={{ left: `${x}%`, top: `${y}%` }}
                className={`absolute size-2 -translate-1/2 rounded-full ring-2 ring-panel ${week === shownWeek ? 'bg-ink' : 'bg-ink-soft'}`}
              />
            ))}
          </motion.div>
        )
      }}
    </GraphFrame>
  )
}
