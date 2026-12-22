import { createFileRoute, Outlet } from '@tanstack/react-router'
import { SettingsShell } from '../../../features/settings/settings-shell.tsx'
import { useWorkspace } from '../../../features/team/use-workspace.ts'

export const Route = createFileRoute('/_signed-in/$workspace/settings')({ component: Settings })

function Settings() {
  return (
    <SettingsShell workspace={useWorkspace(Route.useParams().workspace)}>
      <Outlet />
    </SettingsShell>
  )
}
