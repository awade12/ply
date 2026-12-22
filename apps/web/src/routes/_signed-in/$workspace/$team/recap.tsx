import { createFileRoute, redirect } from '@tanstack/react-router'
import { z } from 'zod'
import { recapQuery } from '../../../../features/recap/data/recap-query.ts'
import { readWeek } from '../../../../features/recap/data/weeks.ts'
import { RecapScreen } from '../../../../features/recap/recap-screen.tsx'
import { findTeam, useWorkspace } from '../../../../features/team/use-workspace.ts'

export const Route = createFileRoute('/_signed-in/$workspace/$team/recap')({
  validateSearch: z.object({ week: z.iso.date().optional().catch(undefined) }),
  loaderDeps: ({ search }) => search,
  loader: async ({ context, params, deps }) => {
    const team = findTeam(context.workspace, params.team)
    if (!team.hasRecap) throw redirect({ to: '/$workspace/$team', params })
    await context.queryClient.ensureQueryData(recapQuery(team.id, readWeek(deps.week)))
  },
  component: TeamRecap,
})

function TeamRecap() {
  const { user } = Route.useRouteContext()
  const params = Route.useParams()
  const { week } = Route.useSearch()
  const workspace = useWorkspace(params.workspace)
  const team = findTeam(workspace, params.team)
  return (
    <RecapScreen
      key={team.id}
      team={team}
      context={{ workspace, userId: user.id }}
      week={readWeek(week)}
    />
  )
}
