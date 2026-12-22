import { createFileRoute } from '@tanstack/react-router'
import { MembersPage } from '../../../../features/settings/pages/members-page.tsx'
import { membersQuery } from '../../../../features/settings/settings-queries.ts'
import { useWorkspace } from '../../../../features/team/use-workspace.ts'

export const Route = createFileRoute('/_signed-in/$workspace/settings/members')({
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(membersQuery(context.workspace.id))
  },
  component: Members,
})

function Members() {
  const { user } = Route.useRouteContext()
  const workspace = useWorkspace(Route.useParams().workspace)
  return <MembersPage context={{ workspace, userId: user.id }} />
}
