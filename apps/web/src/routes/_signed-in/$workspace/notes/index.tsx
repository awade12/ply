import { createFileRoute, redirect } from '@tanstack/react-router'
import { docsSearch, loadDocs } from '../../../../features/document/load-docs.ts'
import { NotesScreen } from '../../../../features/notes/page/notes-screen.tsx'
import { useWorkspace } from '../../../../features/team/use-workspace.ts'

export const Route = createFileRoute('/_signed-in/$workspace/notes/')({
  validateSearch: docsSearch,
  beforeLoad: ({ context: { workspace } }) => {
    if (!workspace.isLimited) return
    throw redirect({ to: '/$workspace/your-move', params: { workspace: workspace.slug } })
  },
  loaderDeps: ({ search }) => search,
  loader: ({ context: { queryClient, workspace }, deps }) =>
    loadDocs(queryClient, { organizationId: workspace.id, projectId: null }, deps),
  component: Notes,
})

function Notes() {
  const { user } = Route.useRouteContext()
  const workspace = useWorkspace(Route.useParams().workspace)
  const { doc, view } = Route.useSearch()
  return <NotesScreen context={{ workspace, userId: user.id }} documentId={doc} view={view} />
}
