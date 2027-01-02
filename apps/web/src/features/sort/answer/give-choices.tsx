import { useQuery } from '@tanstack/react-query'
import {
  describeHolding,
  type Gift,
  type IssueContext,
  listReceivers,
  shortenName,
} from '@tracker/client'
import { useState } from 'react'
import { CheckBox } from '../../../shared/list/check-box.tsx'
import { useHighlight } from '../../../shared/list/use-highlight.ts'
import { Avatar } from '../../../shared/ui/avatar.tsx'
import { Button } from '../../../shared/ui/button.tsx'
import { holdingQuery } from '../data/sort-queries.ts'
import { useSortKeys } from '../data/use-sort-keys.ts'

type GiveChoicesProps = {
  context: IssueContext
  teamId: string
  suggested?: Gift
  hasCycle: boolean
  onGive: (gift: Gift) => void
  onBack: () => void
}

export function GiveChoices(props: GiveChoicesProps) {
  const { context, teamId, suggested, hasCycle, onGive, onBack } = props
  const { workspace, userId } = context
  const { data: holding } = useQuery(holdingQuery(workspace.id))
  const [isInCycle, setIsInCycle] = useState(suggested?.isInCycle ?? false)
  const people = listReceivers(workspace.people, teamId, suggested?.holderId)
  const give = (index: number) => {
    const person = people[index]
    if (person) onGive({ holderId: person.id, isInCycle: hasCycle && isInCycle })
  }
  const { active, activeRow, setIndex, handleKey } = useHighlight(people.length, give)

  useSortKeys((key) => {
    if (/^[1-9]$/.test(key)) give(Number(key) - 1)
    else if (key === 'escape') onBack()
    else if (key === ' ' && hasCycle) setIsInCycle(!isInCycle)
    else if (key === 'arrowdown') return handleKey({ key: 'ArrowDown' })
    else if (key === 'arrowup') return handleKey({ key: 'ArrowUp' })
    else if (key === 'enter') give(active)
    else return false
    return true
  })

  return (
    <div>
      <div className="flex items-center justify-between pb-2">
        <h2 className="text-[15px] leading-6">Who has the move?</h2>
        <Button look="bare" className="-mr-3" title="Back (Esc)" onClick={onBack}>
          Back
        </Button>
      </div>
      <div className="relative -mx-3 flex max-h-[42dvh] flex-col gap-0.5 overflow-y-auto">
        {people.map((person, index) => (
          <button
            key={person.id}
            ref={index === active ? activeRow : undefined}
            type="button"
            onClick={() => give(index)}
            onPointerMove={() => setIndex(index)}
            className={`flex h-11 shrink-0 items-center gap-3 rounded-[10px] px-3 text-left ${index === active ? 'bg-selected' : ''}`}
          >
            <Avatar person={person} />
            <span className="w-28 shrink-0 truncate text-sm @3xl:w-36">
              {person.id === userId ? 'You' : shortenName(person)}
            </span>
            <span className="min-w-0 flex-1 truncate font-normal text-ink-muted">
              {describeHolding(holding, person.id)}
              {person.id === suggested?.holderId && ', suggested'}
            </span>
            {index < 9 && (
              <kbd className="hidden font-sans font-normal text-ink-muted @3xl:block">
                {index + 1}
              </kbd>
            )}
          </button>
        ))}
      </div>
      {hasCycle && (
        <CheckBox className="mt-3 ml-0.5 h-9" isChecked={isInCycle} onChange={setIsInCycle}>
          <span className="flex-1">Also put it in this cycle</span>
          <kbd className="hidden font-sans font-normal text-ink-muted @3xl:block">Space</kbd>
        </CheckBox>
      )}
    </div>
  )
}
