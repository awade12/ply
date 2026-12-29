import { useState } from 'react'
import { Button } from '../../../shared/ui/button.tsx'
import { ChoiceMenu } from '../../../shared/ui/choice-menu.tsx'
import { Icon } from '../../../shared/ui/icon.tsx'
import { useOpenTeam } from '../../shell/sidebar/group/use-open-team.ts'
import { TeamAvatar } from '../../team/avatar/team-avatar.tsx'
import type { Team, Workspace } from '../../team/workspace-queries.ts'
import type { Made } from './use-note-issues.ts'

const describeCount = (count: number) => (count === 1 ? '1 issue' : `${count} issues`)

type MakeIssuesProps = {
  count: number
  workspace: Workspace
  isBusy: boolean
  onMake: (team: Team) => void
}

export function MakeIssues({ count, workspace, isBusy, onMake }: MakeIssuesProps) {
  const { teams } = workspace
  const openTeam = useOpenTeam(workspace, [])
  const [chosenId, setChosenId] = useState<string>()
  const team = teams.find(({ id }) => id === chosenId) ?? openTeam
  if (!team) return null
  return (
    <div className="flex items-center gap-1 pl-1">
      {teams.length > 1 && (
        <ChoiceMenu
          trigger={
            <Button look="bare" className="px-2!" aria-label={`Make them in ${team.name}`}>
              <span className="max-w-32 truncate">in {team.name}</span>
              <Icon name="next" className="rotate-90" />
            </Button>
          }
          selected={team.id}
          choices={teams.map(({ id, name }) => ({
            value: id,
            label: name,
            mark: <TeamAvatar id={id} teams={teams} />,
          }))}
          onChoose={setChosenId}
        />
      )}
      <Button look="main" disabled={isBusy} onClick={() => onMake(team)}>
        Make {describeCount(count)}
      </Button>
    </div>
  )
}

type MadeIssuesProps = { made: Made; isBusy: boolean; onUndo: () => void }

export function MadeIssues({ made: { issueIds, team }, isBusy, onUndo }: MadeIssuesProps) {
  const isOne = issueIds.length === 1
  const waiting = isOne
    ? 'It’s in Sort until someone has it.'
    : 'They’re in Sort until someone has them.'
  return (
    <div
      role="status"
      className="flex items-center gap-3 rounded-2xl bg-selected py-1.5 pr-1.5 pl-4 font-normal text-ink-soft shadow-2xl shadow-black/40"
    >
      <span className="min-w-0 wrap-anywhere">
        {describeCount(issueIds.length)} made in {team.name}. {team.hasSort && waiting}
      </span>
      <Button className="shrink-0" disabled={isBusy} onClick={onUndo}>
        Undo
      </Button>
    </div>
  )
}
