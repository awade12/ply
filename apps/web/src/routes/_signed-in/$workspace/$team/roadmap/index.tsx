import { createFileRoute, redirect } from '@tanstack/react-router'
import { issuesQuery } from '../../../../../features/issue/data/issue-queries.ts'
import { RoadmapScreen } from '../../../../../features/roadmap/team/roadmap-screen.tsx'
import { findTeam, useWorkspace } from '../../../../../features/team/use-workspace.ts'

export const Route = createFileRoute('/_signed-in/$workspace/$team/roadmap/')({
  loader: async ({ context, params }) => {
    const team = findTeam(context.workspace, params.team)
    if (!team.hasRoadmap) throw redirect({ to: '/$workspace/$team', params })
    await context.queryClient.ensureQueryData(issuesQuery(team.id))
  },
  component: TeamRoadmap,
})

function TeamRoadmap() {
  const { user } = Route.useRouteContext()
  const params = Route.useParams()
  const workspace = useWorkspace(params.workspace)
  const team = findTeam(workspace, params.team)
  return <RoadmapScreen key={team.id} team={team} context={{ workspace, userId: user.id }} />
}
