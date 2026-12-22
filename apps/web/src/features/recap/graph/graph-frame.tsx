// Every column is a link to its week. Pointing at one shows its number and date in place of the open week's.
import { Link } from '@tanstack/react-router'
import { type ReactNode, useState } from 'react'
import type { RecapWeek } from '../data/recap-query.ts'
import { describeWeek, nameWeek } from '../data/weeks.ts'

const tops = [2, 4, 6, 8, 10, 12, 16, 20, 30, 40, 50, 60, 80, 100, 140, 200, 300, 400, 600, 1000]

type GraphFrameProps = {
  title: string
  note: string
  weeks: RecapWeek[]
  openWeek: string
  read: (week: RecapWeek) => number | null
  describe: (value: number) => string
  unit: string
  children: (scale: { top: number; shownWeek: string }) => ReactNode
}

export function GraphFrame(props: GraphFrameProps) {
  const { title, note, weeks, openWeek, read, describe, unit, children } = props
  const [pointedWeek, setPointedWeek] = useState<string>()
  const highest = Math.max(...weeks.map((week) => read(week) ?? 0))
  const top = tops.find((value) => value >= highest) ?? highest
  const shownWeek = pointedWeek ?? openWeek
  const shownIndex = weeks.findIndex(({ week }) => week === shownWeek)

  return (
    <section>
      <h2 className="text-[15px] leading-5 font-semibold">{title}</h2>
      <p className="mt-0.5 font-normal text-ink-muted">{note}</p>
      <div className="mt-7 flex gap-2">
        <div aria-hidden="true" className="relative h-36 w-6 shrink-0 font-normal text-ink-muted">
          {[0, top / 2, top].map((tick) => (
            <span
              key={tick}
              style={{ bottom: `${(tick / top) * 100}%` }}
              className="absolute left-0 translate-y-1/2 tabular-nums"
            >
              {tick}
            </span>
          ))}
        </div>
        <div className="relative h-36 min-w-0 flex-1">
          {[0, 50, 100].map((height) => (
            <div
              key={height}
              style={{ bottom: `${height}%` }}
              className="absolute inset-x-0 h-px bg-line"
            />
          ))}
          {children({ top, shownWeek })}
          <ul className="absolute inset-x-0 top-0 -bottom-7 flex">
            {weeks.map((each, index) => {
              const { week } = each
              const value = read(each)
              const isShown = week === shownWeek
              const isNear = Math.abs(index - shownIndex) === 1
              const isNamed = isShown || (!isNear && index % 2 === 1)
              return (
                <li key={week} className="relative min-w-0 flex-1">
                  <Link
                    from="/$workspace/$team/recap"
                    to="."
                    search={{ week }}
                    replace
                    aria-label={`${describeWeek(week)}: ${value === null ? 'nothing finished' : `${describe(value)} ${unit}`}`}
                    aria-current={week === openWeek ? 'true' : undefined}
                    onPointerEnter={() => setPointedWeek(week)}
                    onPointerLeave={() => setPointedWeek(undefined)}
                    onFocus={() => setPointedWeek(week)}
                    onBlur={() => setPointedWeek(undefined)}
                    className="absolute inset-0 rounded-lg"
                  >
                    {isShown && value !== null && (
                      <span
                        style={{ bottom: `calc(${(value / top) * 9}rem + 2.25rem)` }}
                        className="absolute left-1/2 -translate-x-1/2 rounded bg-panel px-1 font-semibold whitespace-nowrap"
                      >
                        {describe(value)}
                      </span>
                    )}
                    <span
                      className={`absolute bottom-0 left-1/2 -translate-x-1/2 font-normal whitespace-nowrap transition-opacity ${isNamed ? '' : 'opacity-0'} ${isShown ? 'text-ink' : 'text-ink-muted'}`}
                    >
                      {nameWeek(week)}
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      </div>
      <div className="h-7" />
    </section>
  )
}
