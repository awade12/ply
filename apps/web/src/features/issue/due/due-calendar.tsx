import { useEffect, useRef, useState } from 'react'
import { addDays, describeToday, readDay, writeDay } from '../../../shared/date/days.ts'
import { Button } from '../../../shared/ui/button.tsx'
import { Icon } from '../../../shared/ui/icon.tsx'
import { weekdayOf } from './read-due-words.ts'

const shownDays = 42
const weekdayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const steps = new Map([
  ['ArrowLeft', -1],
  ['ArrowRight', 1],
  ['ArrowUp', -7],
  ['ArrowDown', 7],
])

const startOfMonth = (day: string) => `${day.slice(0, 7)}-01`

function moveMonth(day: string, count: number) {
  const date = readDay(startOfMonth(day))
  return writeDay(new Date(date.getFullYear(), date.getMonth() + count, 1))
}

type DueCalendarProps = { value: string | null; onChoose: (day: string) => void }

export function DueCalendar({ value, onChoose }: DueCalendarProps) {
  const today = describeToday()
  const [cursor, setCursor] = useState(value ?? today)
  const isMoving = useRef(false)
  const grid = useRef<HTMLFieldSetElement>(null)
  const month = startOfMonth(cursor)
  const firstShown = addDays(month, -weekdayOf(month))
  const days = Array.from({ length: shownDays }, (_, index) => addDays(firstShown, index))

  useEffect(() => {
    if (!isMoving.current) return
    isMoving.current = false
    grid.current?.querySelector<HTMLElement>(`[data-day="${cursor}"]`)?.focus()
  }, [cursor])

  function readLook(day: string) {
    if (day === value) return 'bg-ink font-semibold text-panel'
    const tone = day.slice(0, 7) === month.slice(0, 7) ? 'text-ink-soft' : 'text-ink-muted/50'
    return `hover:bg-chip ${day === today ? 'font-semibold text-ink' : tone}`
  }

  return (
    <div className="px-1 pt-1">
      <div className="flex h-8 items-center pl-1.5">
        <span aria-live="polite" className="flex-1">
          {readDay(month).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
        </span>
        <Button
          look="bare"
          size="icon"
          aria-label="Previous month"
          onClick={() => setCursor(moveMonth(cursor, -1))}
        >
          <Icon name="back" />
        </Button>
        <Button
          look="bare"
          size="icon"
          aria-label="Next month"
          onClick={() => setCursor(moveMonth(cursor, 1))}
        >
          <Icon name="back" className="rotate-180" />
        </Button>
      </div>
      <div aria-hidden="true" className="grid grid-cols-7 text-center text-[11px] text-ink-muted">
        {weekdayNames.map((name) => (
          <span key={name} className="leading-6">
            {name}
          </span>
        ))}
      </div>
      <fieldset ref={grid} aria-label="Days" className="grid grid-cols-7">
        {days.map((day) => (
          <button
            key={day}
            type="button"
            data-day={day}
            tabIndex={day === cursor ? 0 : -1}
            aria-pressed={day === value}
            aria-label={readDay(day).toLocaleDateString(undefined, { dateStyle: 'full' })}
            onClick={() => onChoose(day)}
            onKeyDown={(event) => {
              const step = steps.get(event.key)
              if (!step) return
              event.preventDefault()
              isMoving.current = true
              setCursor(addDays(day, step))
            }}
            className={`h-7.5 rounded-[7px] text-xs tabular-nums transition-colors ${readLook(day)}`}
          >
            {readDay(day).getDate()}
          </button>
        ))}
      </fieldset>
    </div>
  )
}
