import { createFileRoute, redirect } from '@tanstack/react-router'
import { CycleScreen } from '../../../../features/cycle/cycle-screen.tsx'
import { cyclesQuery } from '../../../../features/cycle/cycles-query.ts'
import { issuesQuery } from '../../../../features/issue/data/issue-queries.ts'
import { viewSearch } from '../../../../features/issue/view/view-search.ts'
import { projectsQuery } from '../../../../features/project/projects-query.ts'
import { findTeam, useWorkspace } from '../../../../features/team/use-workspace.ts'

export const Route = createFileRoute('/_signed-in/$workspace/$team/cycle')({
  validateSearch: viewSearch,
  loader: async ({ context, params }) => {
    const team = findTeam(context.workspace, params.team)
    if (!team.hasCycles) throw redirect({ to: '/$workspace/$team', params })
    await Promise.all([
      context.queryClient.ensureQueryData(issuesQuery(team.id)),
      context.queryClient.ensureQueryData(cyclesQuery(team.id)),
      context.queryClient.ensureQueryData(projectsQuery(context.workspace.id)),
    ])
  },
  component: TeamCycle,
})

function TeamCycle() {
  const { user } = Route.useRouteContext()
  const params = Route.useParams()
  const navigate = Route.useNavigate()
  const workspace = useWorkspace(params.workspace)
  const team = findTeam(workspace, params.team)
  return (
    <CycleScreen
      key={team.id}
      team={team}
      context={{ workspace, userId: user.id }}
      search={Route.useSearch()}
      onSearch={(search) => navigate({ search, replace: true })}
    />
  )
}
