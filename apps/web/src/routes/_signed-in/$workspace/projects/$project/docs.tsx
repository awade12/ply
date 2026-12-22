import { createFileRoute } from '@tanstack/react-router'
import { DocsScreen } from '../../../../../features/document/docs-screen.tsx'
import { docsSearch, loadDocs } from '../../../../../features/document/load-docs.ts'
import { useProject } from '../../../../../features/project/use-project.ts'

export const Route = createFileRoute('/_signed-in/$workspace/projects/$project/docs')({
  validateSearch: docsSearch,
  loaderDeps: ({ search }) => search,
  loader: ({ context: { queryClient, workspace }, params, deps }) =>
    loadDocs(queryClient, { organizationId: workspace.id, projectId: params.project }, deps),
  component: Docs,
})

function Docs() {
  const { user } = Route.useRouteContext()
  const { workspace, project } = useProject(Route.useParams())
  const { doc, view } = Route.useSearch()
  return (
    <DocsScreen
      key={project.id}
      project={project}
      context={{ workspace, userId: user.id }}
      documentId={doc}
      view={view}
    />
  )
}
