import { createFileRoute, redirect } from '@tanstack/react-router'
import { cyclesQuery } from '../../../../features/cycle/cycles-query.ts'
import { unsortedQuery } from '../../../../features/sort/data/sort-queries.ts'
import { SortScreen } from '../../../../features/sort/sort-screen.tsx'
import { findTeam, useWorkspace } from '../../../../features/team/use-workspace.ts'

export const Route = createFileRoute('/_signed-in/$workspace/$team/sort')({
  loader: async ({ context, params }) => {
    const team = findTeam(context.workspace, params.team)
    if (!team.hasSort) throw redirect({ to: '/$workspace/$team', params })
    await Promise.all([
      context.queryClient.ensureQueryData(unsortedQuery(team.id)),
      context.queryClient.ensureQueryData(cyclesQuery(team.id)),
    ])
  },
  component: TeamSort,
})

function TeamSort() {
  const { user } = Route.useRouteContext()
  const params = Route.useParams()
  const workspace = useWorkspace(params.workspace)
  const team = findTeam(workspace, params.team)
  return <SortScreen key={team.id} team={team} context={{ workspace, userId: user.id }} />
}
