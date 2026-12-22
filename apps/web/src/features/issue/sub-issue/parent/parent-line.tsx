import { Link } from '@tanstack/react-router'
import type { Team, Workspace } from '../../../team/workspace-queries.ts'
import type { Issue } from '../../data/issue-queries.ts'
import { StatusMark } from '../../marks/status-mark.tsx'
import { describeCounts } from '../sub-issue-counts.tsx'

type ParentLineProps = { parent: Issue; team: Team; workspace: Workspace }

export function ParentLine({ parent, team, workspace }: ParentLineProps) {
  return (
    <p className="mb-2 flex items-center gap-2 font-normal text-ink-muted">
      <span className="shrink-0">Part of</span>
      <Link
        to="/$workspace/$team/$number"
        params={{ workspace: workspace.slug, team: team.code, number: String(parent.number) }}
        className="flex min-w-0 items-center gap-2 font-medium text-ink-soft transition-colors hover:text-ink"
      >
        <StatusMark status={parent.status} />
        <span className="truncate">{parent.title}</span>
      </Link>
      <span className="shrink-0">{describeCounts(parent.subIssueCounts)}</span>
    </p>
  )
}
