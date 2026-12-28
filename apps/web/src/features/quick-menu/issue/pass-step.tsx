import { useQuery } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { Avatar } from '../../../shared/ui/avatar.tsx'
import { Button } from '../../../shared/ui/button.tsx'
import { countDays, describeDays } from '../../issue/data/describe-holder.ts'
import { findTeamOf } from '../../issue/data/issue-context.ts'
import { useChangeIssue } from '../../issue/data/use-change-issue.ts'
import { listHolders, shortenName } from '../../person/describe-person.ts'
import { waitingCountsQuery } from '../data/search-query.ts'
import { hasEveryWord } from '../list/match-text.tsx'
import { MenuList } from '../list/menu-list.tsx'
import type { MenuRow } from '../list/menu-row.tsx'
import type { IssueStepProps } from './issue-step.tsx'

type Waiting = { issueCount: number; oldest: string | null }

function describeWaiting(waiting?: Waiting) {
  if (!waiting) return 'Nothing waiting'
  const days = waiting.oldest ? countDays(waiting.oldest) : 0
  const amount =
    waiting.issueCount === 1 ? '1 issue waiting' : `${waiting.issueCount} issues waiting`
  return days < 1 ? amount : `${amount}, ${describeDays(days)}`
}

export function PassStep({ menu, issue }: IssueStepProps) {
  const { workspace, userId } = menu.context
  const [words, setWords] = useState('')
  const [nextStep, setNextStep] = useState('')
  const noteField = useRef<HTMLTextAreaElement>(null)
  const change = useChangeIssue()
  const { data: counts } = useQuery(waitingCountsQuery(workspace.id))
  const others = listHolders(workspace.people, [issue.teamId]).filter(
    ({ id }) => id !== userId && id !== issue.holderId,
  )

  function pass(holderId: string | null) {
    change.mutate({ issueId: issue.id, change: { holderId, nextStep } })
    menu.close()
  }

  const rows: MenuRow[] = others
    .filter(({ name }) => hasEveryWord(name, words))
    .map((person) => ({
      id: person.id,
      mark: <Avatar person={person} />,
      title: person.name,
      end: counts && describeWaiting(counts.find(({ holderId }) => holderId === person.id)),
      act: () => pass(person.id),
    }))
  if (issue.holderId && hasEveryWord('No one yet', words)) {
    rows.push({ id: 'nobody', mark: <Avatar />, title: 'No one yet', act: () => pass(null) })
  }

  function describeEmpty() {
    if (rows.length > 0) return
    return others.length > 0 ? 'No one has that name.' : "You're the only person here so far."
  }

  return (
    <MenuList
      menu={menu}
      label="Pass to"
      lead={`Pass ${findTeamOf(menu.context, issue).code}-${issue.number} to`}
      placeholder="a name"
      words={words}
      onWords={setWords}
      groups={[{ rows }]}
      message={describeEmpty()}
      hints={['Enter to pass', 'Tab to add a note', 'Esc to go back']}
      onPick={() => noteField.current?.focus()}
      renderBelow={(active) => {
        const person = others.find(({ id }) => id === active?.id)
        const firstName = person && shortenName(person)
        if (!active) return null
        return (
          <div className="flex shrink-0 items-end gap-3 px-5 pt-1 pb-2 max-sm:pb-5">
            <label className="min-w-0 flex-1 font-normal">
              <span className="text-ink-muted">
                {firstName ? `What ${firstName} needs to do` : 'What needs doing next'}
              </span>
              <textarea
                ref={noteField}
                placeholder="Add a note, if it helps"
                value={nextStep}
                maxLength={500}
                rows={2}
                onChange={(event) => setNextStep(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing)
                    return
                  event.preventDefault()
                  active.act()
                }}
                className="mt-1 block w-full resize-none bg-transparent text-sm outline-none placeholder:text-ink-muted"
              />
            </label>
            <Button look="main" className="max-w-1/2 min-w-0" onClick={active.act}>
              <span className="truncate">{firstName ? `Pass to ${firstName}` : 'Pass'}</span>
            </Button>
          </div>
        )
      }}
    />
  )
}
