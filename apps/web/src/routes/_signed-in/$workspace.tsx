import { createFileRoute, Outlet } from '@tanstack/react-router'
import { AskSpace } from '../../features/assistant/ask-space.tsx'
import { UndoProvider } from '../../features/deleted/undo-provider.tsx'
import { useTimeZone } from '../../features/notification/use-time-zone.ts'
import { QuickMenu } from '../../features/quick-menu/quick-menu.tsx'
import { useLiveUpdates } from '../../features/shell/use-live-updates.ts'
import { findWorkspace, useWorkspace } from '../../features/team/use-workspace.ts'

export const Route = createFileRoute('/_signed-in/$workspace')({
  beforeLoad: ({ context, params }) => ({
    workspace: findWorkspace(context.workspaces, params.workspace),
  }),
  component: WorkspaceLayout,
})

function WorkspaceLayout() {
  const { user } = Route.useRouteContext()
  const workspace = useWorkspace(Route.useParams().workspace)
  useLiveUpdates(workspace.id)
  useTimeZone()
  const context = { workspace, userId: user.id }
  return (
    <UndoProvider key={workspace.id}>
      <QuickMenu context={context}>
        <AskSpace context={context}>
          <Outlet />
        </AskSpace>
      </QuickMenu>
    </UndoProvider>
  )
}
