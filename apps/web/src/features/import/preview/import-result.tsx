import { Link } from '@tanstack/react-router'
import { Icon } from '../../../shared/ui/icon.tsx'
import { TeamAvatar } from '../../team/avatar/team-avatar.tsx'
import type { Workspace } from '../../team/workspace-queries.ts'
import { countIssues } from './count-issues.ts'

type ImportResultProps = {
  results: { teamId: string; createdCount: number; skippedCount: number }[]
  workspace: Workspace
}

export function ImportResult({ results, workspace }: ImportResultProps) {
  const createdCount = results.reduce((sum, result) => sum + result.createdCount, 0)
  const skippedCount = results.reduce((sum, result) => sum + result.skippedCount, 0)
  return (
    <div role="status">
      <h2 className="text-[15px] leading-6 font-semibold">
        {createdCount > 0
          ? `${countIssues(createdCount)} ${createdCount === 1 ? 'is' : 'are'} here now`
          : 'Nothing new to bring in'}
      </h2>
      {skippedCount > 0 && (
        <p className="mt-1 text-sm leading-6 font-normal text-ink-soft">
          {countIssues(skippedCount)} {skippedCount === 1 ? 'was' : 'were'} already here and{' '}
          {skippedCount === 1 ? 'stays as it is' : 'stay as they are'}.
        </p>
      )}
      <ul className="-mx-2.5 mt-4 flex flex-col gap-0.5">
        {results.map((result) => {
          const team = workspace.teams.find(({ id }) => id === result.teamId)
          if (!team) return null
          return (
            <li key={team.id}>
              <Link
                to="/$workspace/$team"
                params={{ workspace: workspace.slug, team: team.code }}
                className="flex h-10 items-center gap-3 rounded-lg px-2.5 text-sm transition-colors hover:bg-selected"
              >
                <TeamAvatar id={team.id} teams={workspace.teams} className="size-5" />
                <span className="min-w-0 truncate">{team.name}</span>
                <span className="font-normal text-ink-muted">
                  {countIssues(result.createdCount + result.skippedCount)}
                </span>
                <Icon name="back" className="ml-auto rotate-180 text-ink-muted" />
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
