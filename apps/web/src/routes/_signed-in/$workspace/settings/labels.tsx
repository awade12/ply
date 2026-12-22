import { createFileRoute } from '@tanstack/react-router'
import { LabelsPage } from '../../../../features/settings/pages/labels-page.tsx'
import { useWorkspace } from '../../../../features/team/use-workspace.ts'

export const Route = createFileRoute('/_signed-in/$workspace/settings/labels')({
  component: Settings,
})

function Settings() {
  return <LabelsPage workspace={useWorkspace(Route.useParams().workspace)} />
}
