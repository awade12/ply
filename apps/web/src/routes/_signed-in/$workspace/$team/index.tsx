import { createFileRoute } from '@tanstack/react-router'
import { issuesQuery } from '../../../../features/issue/data/issue-queries.ts'
import { IssueScreen } from '../../../../features/issue/issue-screen.tsx'
import { viewSearch } from '../../../../features/issue/view/view-search.ts'
import { projectsQuery } from '../../../../features/project/projects-query.ts'
import { findTeam, useWorkspace } from '../../../../features/team/use-workspace.ts'

export const Route = createFileRoute('/_signed-in/$workspace/$team/')({
  validateSearch: viewSearch,
  loader: async ({ context, params }) => {
    const team = findTeam(context.workspace, params.team)
    await Promise.all([
      context.queryClient.ensureQueryData(issuesQuery(team.id)),
      context.queryClient.ensureQueryData(projectsQuery(context.workspace.id)),
    ])
  },
  component: TeamIssues,
})

function TeamIssues() {
  const { user } = Route.useRouteContext()
  const params = Route.useParams()
  const navigate = Route.useNavigate()
  const workspace = useWorkspace(params.workspace)
  const team = findTeam(workspace, params.team)
  return (
    <IssueScreen
      key={team.id}
      team={team}
      context={{ workspace, userId: user.id }}
      search={Route.useSearch()}
      onSearch={(search) => navigate({ search, replace: true })}
    />
  )
}
