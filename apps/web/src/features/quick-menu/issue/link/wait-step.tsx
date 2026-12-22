import { useState } from 'react'
import { Icon } from '../../../../shared/ui/icon.tsx'
import { findTeamOf } from '../../../issue/data/issue-context.ts'
import { StatusMark } from '../../../issue/marks/status-mark.tsx'
import { useIssueChoices } from '../../../issue/pick/use-issue-choices.ts'
import { useWaits } from '../../../issue/wait/use-waits.ts'
import { MenuList } from '../../list/menu-list.tsx'
import type { IssueStepProps } from '../issue-step.tsx'

const hints = ['Enter to choose', 'Esc to go back']

export function WaitStep({ menu, issue }: IssueStepProps) {
  const [words, setWords] = useState('')
  const { canWaitOn, waitOn, stopRows } = useWaits(issue)
  const choices = useIssueChoices(issue.teamId, menu.context, words, canWaitOn)

  const actAndClose = (act: () => void) => () => {
    act()
    menu.close()
  }
  const stops = stopRows.map(({ act, ...row }) => ({
    ...row,
    mark: <Icon name="close" className="text-ink-muted" />,
    act: actAndClose(act),
  }))
  const rows = (choices ?? []).map((blocker) => ({
    id: blocker.id,
    mark: <StatusMark status={blocker.status} />,
    title: blocker.title,
    end: `${findTeamOf(menu.context, blocker).code}-${blocker.number}`,
    act: actAndClose(() => waitOn(blocker)),
  }))
  return (
    <MenuList
      menu={menu}
      label="Wait on"
      placeholder="Find what has to be done first"
      words={words}
      onWords={setWords}
      groups={[{ rows: words.trim() ? rows : [...stops, ...rows] }]}
      message={choices?.length === 0 ? 'No issue matches that.' : undefined}
      isBusy={!choices}
      hints={hints}
    />
  )
}
