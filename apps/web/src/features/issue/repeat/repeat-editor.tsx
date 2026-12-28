import { findNextRepeat, type Repeat, repeatRhythms } from '@tracker/contract'
import { type ReactNode, type RefObject, useEffect, useState } from 'react'
import { describeToday } from '../../../shared/date/days.ts'
import { Avatar } from '../../../shared/ui/avatar.tsx'
import { Icon } from '../../../shared/ui/icon.tsx'
import { listHolders } from '../../person/describe-person.ts'
import type { IssueContext } from '../data/issue-context.ts'
import type { Issue } from '../data/issue-queries.ts'
import { DueCalendar } from '../due/due-calendar.tsx'
import { describeEarly, describeNext, describeRhythm, listEarlyChoices } from './describe-repeat.ts'

type Step = 'summary' | 'rhythm' | 'day' | 'person' | 'early'

type RepeatEditorProps = {
  issue: Issue
  context: IssueContext
  start: RefObject<HTMLDivElement | null>
  onChange: (repeat: Repeat) => void
  onStop: () => void
}

function RepeatOption(props: { onClick: () => void; hint?: string; children: ReactNode }) {
  const { onClick, hint, children } = props
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-8 w-full items-center justify-between gap-3 rounded-[7px] px-2 text-left hover:bg-chip focus-visible:bg-chip"
    >
      <span className="flex min-w-0 items-center gap-2 truncate">{children}</span>
      {hint && <span className="truncate font-normal text-ink-muted">{hint}</span>}
    </button>
  )
}

export function RepeatEditor({ issue, context, start, onChange, onStop }: RepeatEditorProps) {
  const { repeat } = issue
  const [step, setStep] = useState<Step>(repeat ? 'summary' : 'rhythm')
  const [isTooSoon, setIsTooSoon] = useState(false)
  const { people } = context.workspace
  const today = describeToday()
  const first = issue.dueOn ?? today

  useEffect(() => start.current?.focus(), [step])

  function save(change: Partial<Repeat>) {
    if (repeat) onChange({ ...repeat, ...change })
    setStep('summary')
  }

  function findNext(every: Repeat['every']) {
    const [, later = today] = [first, today].sort()
    return findNextRepeat(every, first, later)
  }

  function chooseRhythm(every: Repeat['every']) {
    const { timeZone } = Intl.DateTimeFormat().resolvedOptions()
    const holderId = repeat ? repeat.holderId : issue.holderId
    onChange({ every, nextOn: findNext(every), daysEarly: 0, holderId, timeZone })
    setStep('summary')
  }

  const nameHolder = (id: string | null) => {
    if (id === context.userId) return 'You'
    return people.find((person) => person.id === id)?.name ?? 'No one yet'
  }

  return (
    <div ref={start} tabIndex={-1} className="outline-none">
      {step !== 'summary' && repeat && (
        <RepeatOption onClick={() => setStep('summary')}>
          <Icon name="back" className="text-ink-muted" />
          Back
        </RepeatOption>
      )}
      {step === 'summary' && repeat && (
        <>
          <RepeatOption hint={describeRhythm(repeat.every)} onClick={() => setStep('rhythm')}>
            Comes back
          </RepeatOption>
          <RepeatOption hint={describeNext(repeat)} onClick={() => setStep('day')}>
            Next one due
          </RepeatOption>
          <RepeatOption hint={nameHolder(repeat.holderId)} onClick={() => setStep('person')}>
            Give it to
          </RepeatOption>
          {listEarlyChoices(repeat.every).length > 1 && (
            <RepeatOption hint={describeEarly(repeat.daysEarly)} onClick={() => setStep('early')}>
              Show it
            </RepeatOption>
          )}
          <RepeatOption onClick={onStop}>
            <span className="text-ink-soft">Stop repeating</span>
          </RepeatOption>
        </>
      )}
      {step === 'rhythm' &&
        repeatRhythms.map((every) => (
          <RepeatOption
            key={every}
            hint={describeNext({ nextOn: findNext(every) })}
            onClick={() => chooseRhythm(every)}
          >
            {describeRhythm(every)}
          </RepeatOption>
        ))}
      {step === 'day' && repeat && (
        <>
          <DueCalendar
            value={repeat.nextOn}
            onChoose={(nextOn) => {
              setIsTooSoon(nextOn <= today)
              if (nextOn > today) save({ nextOn })
            }}
          />
          {isTooSoon && (
            <p role="alert" className="px-2 py-1.5 font-normal text-ink-soft">
              Choose a day after today
            </p>
          )}
        </>
      )}
      {step === 'person' && (
        <div className="max-h-72 overflow-y-auto">
          {listHolders(people, [issue.teamId]).map((person) => (
            <RepeatOption key={person.id} onClick={() => save({ holderId: person.id })}>
              <Avatar person={person} />
              {nameHolder(person.id)}
            </RepeatOption>
          ))}
          <RepeatOption onClick={() => save({ holderId: null })}>
            <Avatar />
            No one yet
          </RepeatOption>
        </div>
      )}
      {step === 'early' &&
        repeat &&
        listEarlyChoices(repeat.every).map((daysEarly) => (
          <RepeatOption key={daysEarly} onClick={() => save({ daysEarly })}>
            {describeEarly(daysEarly)}
          </RepeatOption>
        ))}
    </div>
  )
}
