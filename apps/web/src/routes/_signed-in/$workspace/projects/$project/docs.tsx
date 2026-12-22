import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { DocsScreen } from '../../../../../features/document/docs-screen.tsx'
import {
  deletedDocumentsQuery,
  documentQuery,
  documentsQuery,
} from '../../../../../features/document/documents-query.ts'
import { useProject } from '../../../../../features/project/use-project.ts'

export const Route = createFileRoute('/_signed-in/$workspace/projects/$project/docs')({
  validateSearch: z.object({
    doc: z.string().optional().catch(undefined),
    view: z.enum(['history', 'deleted']).optional().catch(undefined),
  }),
  loaderDeps: ({ search }) => search,
  loader: async ({ context: { queryClient }, params, deps: { doc, view } }) => {
    const [documents] = await Promise.all([
      queryClient.ensureQueryData(documentsQuery(params.project)),
      queryClient.ensureQueryData(deletedDocumentsQuery(params.project)),
    ])
    const opened = documents.find(({ id }) => id === doc) ?? documents[0]
    if (opened && !view) await queryClient.ensureQueryData(documentQuery(opened.id))
  },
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
