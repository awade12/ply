import { createFileRoute } from '@tanstack/react-router'
import { agentsQuery } from '../../../features/agent/agent-queries.ts'
import { AgentsPage } from '../../../features/agent/agents-page.tsx'
import { useWorkspace } from '../../../features/team/use-workspace.ts'

export const Route = createFileRoute('/_signed-in/$workspace/settings/agents')({
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(agentsQuery(context.workspace.id))
  },
  component: Agents,
})

function Agents() {
  const { user } = Route.useRouteContext()
  const workspace = useWorkspace(Route.useParams().workspace)
  return <AgentsPage context={{ workspace, userId: user.id }} />
}
