import { Link } from '@tanstack/react-router'
import { Icon } from '../../../../shared/ui/icon.tsx'
import { TeamAvatar } from '../../../team/avatar/team-avatar.tsx'
import type { Workspace } from '../../../team/workspace-queries.ts'
import { SettingsPage } from '../../settings-page.tsx'

const linkLook =
  'inline-flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-ink-soft transition-colors hover:bg-selected hover:text-ink'

export function TeamsPage({ workspace }: { workspace: Workspace }) {
  return (
    <SettingsPage title="Teams" intro="Each team has its own issues, cycles and backlog.">
      <div className="-mx-2.5 flex flex-col gap-0.5">
        {workspace.teams.map(({ id, name, code }) => (
          <Link
            key={id}
            to="/$workspace/settings/teams/$team"
            params={{ workspace: workspace.slug, team: code }}
            className="flex h-11 items-center gap-3 rounded-[10px] px-2.5 text-sm transition-colors hover:bg-selected"
          >
            <TeamAvatar id={id} teams={workspace.teams} className="size-5" />
            <span className="min-w-0 truncate">{name}</span>
            <span className="flex-1 font-normal text-ink-muted">{code}</span>
            <Icon name="back" className="rotate-180 text-ink-muted" />
          </Link>
        ))}
      </div>
      <div className="-ml-2.5 mt-6 flex flex-wrap gap-x-2">
        <Link to="/create-team" search={{ workspace: workspace.slug }} className={linkLook}>
          <Icon name="plus" />
          Create a team
        </Link>
        <Link
          to="/$workspace/settings/import"
          params={{ workspace: workspace.slug }}
          className={linkLook}
        >
          <Icon name="under" />
          Import from Linear
        </Link>
      </div>
    </SettingsPage>
  )
}
