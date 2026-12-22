import { useState } from 'react'
import { Icon } from '../../../../shared/ui/icon.tsx'
import { findTeamOf } from '../../../issue/data/issue-context.ts'
import { useChangeIssue } from '../../../issue/data/use-change-issue.ts'
import { StatusMark } from '../../../issue/marks/status-mark.tsx'
import { useIssueChoices } from '../../../issue/pick/use-issue-choices.ts'
import { canHold } from '../../../issue/sub-issue/parent/can-hold.ts'
import { MenuList } from '../../list/menu-list.tsx'
import type { IssueStepProps } from '../issue-step.tsx'

const hints = ['Enter to choose', 'Esc to go back']

export function ParentStep({ menu, issue }: IssueStepProps) {
  const [words, setWords] = useState('')
  const change = useChangeIssue()
  const choices = useIssueChoices(issue.teamId, menu.context, words, canHold([issue]))

  function save(parentId: string | null) {
    change.mutate({ issueId: issue.id, change: { parentId } })
    menu.close()
  }

  const leaveRow = {
    id: 'leave',
    mark: <Icon name="close" className="text-ink-muted" />,
    title: 'Not part of anything',
    act: () => save(null),
  }
  const rows = (choices ?? []).map((parent) => ({
    id: parent.id,
    mark: <StatusMark status={parent.status} />,
    title: parent.title,
    end: `${findTeamOf(menu.context, parent).code}-${parent.number}`,
    act: () => save(parent.id),
  }))
  return (
    <MenuList
      menu={menu}
      label="Move under"
      placeholder="Find an issue to move it under"
      words={words}
      onWords={setWords}
      groups={[{ rows: issue.parentId && !words.trim() ? [leaveRow, ...rows] : rows }]}
      message={choices?.length === 0 ? 'No issue matches that.' : undefined}
      isBusy={!choices}
      hints={hints}
    />
  )
}
