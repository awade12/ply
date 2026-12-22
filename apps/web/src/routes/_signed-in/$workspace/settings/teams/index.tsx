import { createFileRoute } from '@tanstack/react-router'
import { TeamsPage } from '../../../../../features/settings/pages/team/teams-page.tsx'
import { useWorkspace } from '../../../../../features/team/use-workspace.ts'

export const Route = createFileRoute('/_signed-in/$workspace/settings/teams/')({
  component: Settings,
})

function Settings() {
  return <TeamsPage workspace={useWorkspace(Route.useParams().workspace)} />
}
