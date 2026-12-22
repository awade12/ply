import { createFileRoute } from '@tanstack/react-router'
import { agentsQuery } from '../../../features/agent/agent-queries.ts'
import { connectionsQuery } from '../../../features/connection/connection-queries.ts'
import { ConnectionsPage } from '../../../features/connection/connections-page.tsx'
import { keysQuery } from '../../../features/connection/keys/key-queries.ts'
import { webhooksQuery } from '../../../features/connection/webhooks/webhook-queries.ts'
import { useWorkspace } from '../../../features/team/use-workspace.ts'

export const Route = createFileRoute('/_signed-in/$workspace/settings/connections')({
  loader: async ({ context: { queryClient, workspace } }) => {
    await Promise.all([
      queryClient.ensureQueryData(connectionsQuery(workspace.id)),
      queryClient.ensureQueryData(agentsQuery(workspace.id)),
      queryClient.ensureQueryData(keysQuery(workspace.id)),
      workspace.role !== 'member' && queryClient.ensureQueryData(webhooksQuery(workspace.id)),
    ])
  },
  component: Connections,
})

function Connections() {
  return <ConnectionsPage workspace={useWorkspace(Route.useParams().workspace)} />
}
