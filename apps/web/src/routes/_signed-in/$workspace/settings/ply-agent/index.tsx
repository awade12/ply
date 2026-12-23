import { createFileRoute } from '@tanstack/react-router'
import { assistantQuery } from '../../../../../features/assistant/assistant-queries.ts'
import { AssistantPage } from '../../../../../features/assistant/connect/assistant-page.tsx'
import { useWorkspace } from '../../../../../features/team/use-workspace.ts'

export const Route = createFileRoute('/_signed-in/$workspace/settings/ply-agent/')({
  loader: ({ context: { queryClient, workspace } }) =>
    queryClient.ensureQueryData(assistantQuery(workspace.id)),
  component: PlyAgent,
})

function PlyAgent() {
  return <AssistantPage workspace={useWorkspace(Route.useParams().workspace)} />
}
