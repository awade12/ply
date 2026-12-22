import { useState } from 'react'
import { formatDay, readDay } from '../../../shared/date/days.ts'
import { Icon } from '../../../shared/ui/icon.tsx'
import { useChangeIssue } from '../../issue/data/use-change-issue.ts'
import { findDueChoices } from '../../issue/due/read-due-words.ts'
import { statusChoices } from '../../issue/marks/choices.tsx'
import { hasEveryWord } from '../list/match-text.tsx'
import { MenuList } from '../list/menu-list.tsx'
import type { IssueStepProps } from './issue-step.tsx'

const hints = ['Enter to choose', 'Esc to go back']

export function StatusStep({ menu, issue }: IssueStepProps) {
  const [words, setWords] = useState('')
  const change = useChangeIssue()
  const rows = statusChoices
    .filter(({ label }) => hasEveryWord(label, words))
    .map(({ value, label, mark }) => ({
      id: value,
      mark,
      title: label,
      isChosen: value === issue.status,
      act: () => {
        if (value !== issue.status) {
          change.mutate({ issueId: issue.id, change: { status: value } })
        }
        menu.close()
      },
    }))
  return (
    <MenuList
      menu={menu}
      label="Status"
      placeholder="Change status to"
      words={words}
      onWords={setWords}
      groups={[{ rows }]}
      message={rows.length === 0 ? 'No status has that name.' : undefined}
      hints={hints}
    />
  )
}

export function DueStep({ menu, issue }: IssueStepProps) {
  const [words, setWords] = useState('')
  const change = useChangeIssue()

  function save(dueOn: string | null) {
    if (dueOn !== issue.dueOn) change.mutate({ issueId: issue.id, change: { dueOn } })
    menu.close()
  }

  const rows = findDueChoices(words).map(({ label, day }) => ({
    id: label,
    mark: <Icon name="calendar" className="text-ink-muted" />,
    title: label,
    end: formatDay(readDay(day)),
    act: () => save(day),
  }))
  const removeRow = {
    id: 'remove',
    mark: <Icon name="close" className="text-ink-muted" />,
    title: 'Remove date',
    end: issue.dueOn && formatDay(readDay(issue.dueOn)),
    act: () => save(null),
  }
  return (
    <MenuList
      menu={menu}
      label="Due date"
      placeholder="Type a date, like “next Friday”"
      words={words}
      onWords={setWords}
      groups={[{ rows: issue.dueOn && !words.trim() ? [...rows, removeRow] : rows }]}
      message={rows.length === 0 ? 'Try “tomorrow”, “Jan 8” or “in 3 days”' : undefined}
      hints={hints}
    />
  )
}
