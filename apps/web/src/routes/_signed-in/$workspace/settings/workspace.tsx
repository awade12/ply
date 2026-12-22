import { createFileRoute } from '@tanstack/react-router'
import { WorkspacePage } from '../../../../features/settings/pages/workspace-page.tsx'
import { useWorkspace } from '../../../../features/team/use-workspace.ts'

export const Route = createFileRoute('/_signed-in/$workspace/settings/workspace')({
  component: Settings,
})

function Settings() {
  return <WorkspacePage workspace={useWorkspace(Route.useParams().workspace)} />
}
