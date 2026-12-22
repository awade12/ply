import { createFileRoute } from '@tanstack/react-router'
import { DeletedPage } from '../../../features/deleted/deleted-page.tsx'
import { deletedQuery } from '../../../features/deleted/deleted-queries.ts'
import { useWorkspace } from '../../../features/team/use-workspace.ts'

export const Route = createFileRoute('/_signed-in/$workspace/settings/deleted')({
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(deletedQuery(context.workspace.id))
  },
  component: Deleted,
})

function Deleted() {
  const { user } = Route.useRouteContext()
  const workspace = useWorkspace(Route.useParams().workspace)
  return <DeletedPage context={{ workspace, userId: user.id }} />
}
