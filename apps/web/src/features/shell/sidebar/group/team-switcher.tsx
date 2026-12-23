import { Menu } from '@base-ui/react/menu'
import { useMatch, useNavigate } from '@tanstack/react-router'
import { Icon } from '../../../../shared/ui/icon.tsx'
import { MenuPopup, menuRow } from '../../../../shared/window/menu-popup.tsx'
import { TeamAvatar } from '../../../team/avatar/team-avatar.tsx'
import type { Team, Workspace } from '../../../team/workspace-queries.ts'

type TeamSwitcherProps = { team: Team; workspace: Workspace; onLeave: () => void }

export function TeamSwitcher({ team, workspace, onLeave }: TeamSwitcherProps) {
  const navigate = useNavigate()
  const isCycleOpen = useMatch({ from: '/_signed-in/$workspace/$team/cycle', shouldThrow: false })
  const isSortOpen = useMatch({ from: '/_signed-in/$workspace/$team/sort', shouldThrow: false })
  const isRecapOpen = useMatch({ from: '/_signed-in/$workspace/$team/recap', shouldThrow: false })
  const isRoadmapOpen = useMatch({
    from: '/_signed-in/$workspace/$team/roadmap/',
    shouldThrow: false,
  })

  function findSamePage({ hasCycles, hasSort, hasRecap, hasRoadmap }: Team) {
    if (isCycleOpen && hasCycles) return '/cycle'
    if (isSortOpen && hasSort) return '/sort'
    if (isRecapOpen && hasRecap) return '/recap'
    return isRoadmapOpen && hasRoadmap ? '/roadmap' : ''
  }

  function openTeam(next: Team) {
    onLeave()
    void navigate({
      to: `/$workspace/$team${findSamePage(next)}`,
      params: { workspace: workspace.slug, team: next.code },
    })
  }

  function openSettings() {
    onLeave()
    void navigate({
      to: '/$workspace/settings/teams/$team',
      params: { workspace: workspace.slug, team: team.code },
    })
  }

  function createTeam() {
    onLeave()
    void navigate({ to: '/create-team', search: { workspace: workspace.slug } })
  }

  return (
    <Menu.Root modal={false}>
      <Menu.Trigger
        data-glide
        aria-label={`${team.name}, switch team`}
        className="flex h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-sm font-semibold transition-colors data-popup-open:bg-selected"
      >
        <TeamAvatar id={team.id} teams={workspace.teams} className="size-5" />
        <span className="min-w-0 flex-1 truncate">{team.name}</span>
        <Icon name="switch" className="text-ink-muted" />
      </Menu.Trigger>
      <MenuPopup>
        <div className="flex w-54 flex-col gap-0.5">
          {workspace.teams.map((each) => (
            <Menu.Item key={each.id} className={menuRow} onClick={() => openTeam(each)}>
              <TeamAvatar id={each.id} teams={workspace.teams} className="size-5" />
              <span className="min-w-0 flex-1 truncate text-ink">{each.name}</span>
              {each.id === team.id && <Icon name="check" className="text-ink" />}
            </Menu.Item>
          ))}
          <Menu.Item className={`${menuRow} mt-1.5`} onClick={openSettings}>
            <span className="grid size-5 shrink-0 place-items-center text-ink-muted">
              <Icon name="settings" />
            </span>
            Team settings
          </Menu.Item>
          <Menu.Item className={menuRow} onClick={createTeam}>
            <span className="grid size-5 shrink-0 place-items-center text-ink-muted">
              <Icon name="plus" />
            </span>
            New team
          </Menu.Item>
        </div>
      </MenuPopup>
    </Menu.Root>
  )
}
