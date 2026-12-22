import { type ReactElement, type RefObject, useRef, useState } from 'react'
import { formatDay, readDay } from '../../../shared/date/days.ts'
import { PopoverWindow } from '../../../shared/window/popover-window.tsx'
import { DueCalendar } from './due-calendar.tsx'
import { findDueChoices, readDueWords } from './read-due-words.ts'

type DueMenuProps = {
  value: string | null
  trigger: ReactElement
  nextField?: RefObject<HTMLElement | null>
  onChange: (dueOn: string | null) => void
}

export function DueMenu({ value, trigger, nextField, onChange }: DueMenuProps) {
  const field = useRef<HTMLInputElement>(null)
  return (
    <PopoverWindow
      label="Due date"
      trigger={trigger}
      firstField={field}
      nextField={nextField}
      className="w-67"
    >
      {(close) => (
        <DuePicker
          value={value}
          field={field}
          onChoose={(dueOn) => {
            close()
            if (dueOn !== value) onChange(dueOn)
          }}
        />
      )}
    </PopoverWindow>
  )
}

const rowLook =
  'flex h-8 w-full items-center justify-between rounded-[7px] px-2 text-left hover:bg-chip focus-visible:bg-chip'

type DuePickerProps = {
  value: string | null
  field: RefObject<HTMLInputElement | null>
  onChoose: (dueOn: string | null) => void
}

function DuePicker({ value, field, onChoose }: DuePickerProps) {
  const [words, setWords] = useState('')
  const found = readDueWords(words)
  const choices = findDueChoices(words)
  return (
    <>
      <input
        ref={field}
        aria-label="Type a date"
        placeholder="Type a date, like “next Friday”"
        value={words}
        onChange={(event) => setWords(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
          event.preventDefault()
          if (found) onChoose(found)
        }}
        className="h-9 w-full bg-transparent px-2.5 outline-none placeholder:font-normal placeholder:text-ink-muted"
      />
      {choices.length === 0 ? (
        <p className="flex h-8 items-center px-2 font-normal text-ink-muted">
          Try “tomorrow”, “Jan 8” or “in 3 days”
        </p>
      ) : (
        choices.map(({ label, day }) => (
          <button key={label} type="button" onClick={() => onChoose(day)} className={rowLook}>
            {label}
            <span className="font-normal text-ink-muted">{formatDay(readDay(day))}</span>
          </button>
        ))
      )}
      <DueCalendar key={found} value={found ?? value} onChoose={onChoose} />
      {value && (
        <button
          type="button"
          onClick={() => onChoose(null)}
          className={`mt-1 text-ink-soft ${rowLook}`}
        >
          Remove date
        </button>
      )}
    </>
  )
}
