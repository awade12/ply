import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { ImportPage } from '../../../../../features/import/import-page.tsx'
import { membersQuery } from '../../../../../features/settings/settings-queries.ts'
import { useWorkspace } from '../../../../../features/team/use-workspace.ts'

export const Route = createFileRoute('/_signed-in/$workspace/settings/import/')({
  validateSearch: z.object({ team: z.string().optional().catch(undefined) }),
  loader: ({ context }) => context.queryClient.ensureQueryData(membersQuery(context.workspace.id)),
  component: Import,
})

function Import() {
  const { user } = Route.useRouteContext()
  const workspace = useWorkspace(Route.useParams().workspace)
  return <ImportPage context={{ workspace, userId: user.id }} startTeam={Route.useSearch().team} />
}
