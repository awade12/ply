// Choosing one team while someone sees all of them leaves only that team. At least one always stays.
import { Menu } from '@base-ui/react/menu'
import { useState } from 'react'
import { Button } from '../../../../shared/ui/button.tsx'
import { Icon } from '../../../../shared/ui/icon.tsx'
import { MenuPopup, menuRow } from '../../../../shared/window/menu-popup.tsx'
import { TeamAvatar } from '../../../team/avatar/team-avatar.tsx'
import type { Team } from '../../../team/workspace-queries.ts'

export function nameTeams(teams: Team[], teamIds: string[] | null) {
  if (!teamIds) return 'All teams'
  const names = teams.filter(({ id }) => teamIds.includes(id)).map(({ name }) => name)
  return names.join(', ') || 'No teams'
}

type TeamsMenuProps = {
  label: string
  teams: Team[]
  value: string[] | null
  isDisabled?: boolean
  onChoose: (teamIds: string[] | null) => void
}

export function TeamsMenu({ label, teams, value, isDisabled, onChoose }: TeamsMenuProps) {
  const [chosen, setChosen] = useState(value)

  function changeOpen(isOpen: boolean) {
    if (isOpen) setChosen(value)
    else if (chosen?.toSorted().join() !== value?.toSorted().join()) onChoose(chosen)
  }

  function toggle(id: string, isWanted: boolean) {
    if (!chosen) return setChosen([id])
    const next = isWanted ? [...chosen, id] : chosen.filter((each) => each !== id)
    if (next.length > 0) setChosen(next)
  }

  return (
    <Menu.Root onOpenChange={changeOpen}>
      <Menu.Trigger
        render={
          <Button
            look="bare"
            className="min-w-0 font-normal"
            disabled={isDisabled}
            aria-label={`${label}: ${nameTeams(teams, value)}`}
          >
            <span className="truncate">{nameTeams(teams, value)}</span>
          </Button>
        }
      />
      <MenuPopup>
        <Menu.CheckboxItem
          checked={!chosen}
          onCheckedChange={() => setChosen(null)}
          className={menuRow}
        >
          <Icon name="issues" className="size-4" />
          <TeamName name="All teams" />
        </Menu.CheckboxItem>
        {teams.map(({ id, name }) => (
          <Menu.CheckboxItem
            key={id}
            checked={chosen?.includes(id) ?? false}
            onCheckedChange={(isWanted) => toggle(id, isWanted)}
            className={menuRow}
          >
            <TeamAvatar id={id} teams={teams} />
            <TeamName name={name} />
          </Menu.CheckboxItem>
        ))}
      </MenuPopup>
    </Menu.Root>
  )
}

const TeamName = ({ name }: { name: string }) => (
  <>
    <span className="max-w-60 flex-1 truncate">{name}</span>
    <span className="grid size-4 shrink-0 place-items-center">
      <Menu.CheckboxItemIndicator>
        <Icon name="check" className="text-ink" />
      </Menu.CheckboxItemIndicator>
    </span>
  </>
)
