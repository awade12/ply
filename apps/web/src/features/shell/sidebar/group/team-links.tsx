import { useQuery } from '@tanstack/react-query'
import { useMatch } from '@tanstack/react-router'
import { Icon } from '../../../../shared/ui/icon.tsx'
import { unsortedCountsQuery } from '../../../sort/data/sort-queries.ts'
import type { Team, Workspace } from '../../../team/workspace-queries.ts'
import { SidebarLink } from '../sidebar-item.tsx'

type TeamLinksProps = { team: Team; workspace: Workspace; onLeave: () => void }

export function TeamLinks({ team, workspace, onLeave }: TeamLinksProps) {
  const params = { workspace: workspace.slug, team: team.code }
  const issuesPage = useMatch({ from: '/_signed-in/$workspace/$team/', shouldThrow: false })
  const { data: counts } = useQuery(unsortedCountsQuery(workspace.id))
  const unsortedCount = counts?.find(({ teamId }) => teamId === team.id)?.count
  const openView = workspace.views.find(({ id }) => id === issuesPage?.search.view)
  return (
    <div className="flex flex-col gap-0.5">
      <SidebarLink
        mark={<Icon name="issues" />}
        to="/$workspace/$team"
        params={params}
        isCurrent={issuesPage?.params.team === team.code && !openView}
        onClick={onLeave}
      >
        Issues
      </SidebarLink>
      {team.hasCycles && (
        <SidebarLink
          mark={<Icon name="cycle" />}
          to="/$workspace/$team/cycle"
          params={params}
          activeOptions={{ includeSearch: false }}
          onClick={onLeave}
        >
          Cycle
        </SidebarLink>
      )}
      {team.hasSort && (
        <SidebarLink
          mark={<Icon name="sort" />}
          to="/$workspace/$team/sort"
          params={params}
          onClick={onLeave}
        >
          Sort
          {unsortedCount && (
            <span className="ml-auto font-normal text-ink-muted">{unsortedCount}</span>
          )}
        </SidebarLink>
      )}
      {team.hasRecap && (
        <SidebarLink
          mark={<Icon name="recap" />}
          to="/$workspace/$team/recap"
          params={params}
          activeOptions={{ includeSearch: false }}
          onClick={onLeave}
        >
          Recap
        </SidebarLink>
      )}
      {team.hasRoadmap && (
        <SidebarLink
          mark={<Icon name="roadmap" />}
          to="/$workspace/$team/roadmap"
          params={params}
          onClick={onLeave}
        >
          Roadmap
        </SidebarLink>
      )}
      {workspace.views
        .filter(({ teamId }) => teamId === team.id)
        .map(({ id, name, filters }) => (
          <SidebarLink
            key={id}
            mark={<Icon name="filter" />}
            to="/$workspace/$team"
            params={params}
            search={{ ...filters, view: id }}
            isCurrent={openView?.id === id}
            onClick={onLeave}
          >
            <span className="truncate">{name}</span>
          </SidebarLink>
        ))}
    </div>
  )
}
