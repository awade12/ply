import { createFileRoute } from '@tanstack/react-router'
import { TeamPage } from '../../../../../features/settings/pages/team/team-page.tsx'
import { findTeam, useWorkspace } from '../../../../../features/team/use-workspace.ts'

export const Route = createFileRoute('/_signed-in/$workspace/settings/teams/$team')({
  component: TeamSettings,
})

function TeamSettings() {
  const params = Route.useParams()
  const team = findTeam(useWorkspace(params.workspace), params.team)
  return <TeamPage key={team.id} team={team} />
}
