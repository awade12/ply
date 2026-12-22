import { createFileRoute } from '@tanstack/react-router'
import { movesQuery } from '../../../features/move/moves-query.ts'
import { YourMoveScreen } from '../../../features/move/your-move-screen.tsx'
import { useWorkspace } from '../../../features/team/use-workspace.ts'

export const Route = createFileRoute('/_signed-in/$workspace/your-move')({
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(movesQuery(context.workspace.id))
  },
  component: YourMove,
})

function YourMove() {
  const { user } = Route.useRouteContext()
  const workspace = useWorkspace(Route.useParams().workspace)
  return <YourMoveScreen workspace={workspace} userId={user.id} />
}
