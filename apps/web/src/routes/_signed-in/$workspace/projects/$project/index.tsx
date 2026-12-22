import { createFileRoute } from '@tanstack/react-router'
import { documentsQuery } from '../../../../../features/document/documents-query.ts'
import { ProjectOverview } from '../../../../../features/project/page/project-overview.tsx'
import { useProject } from '../../../../../features/project/use-project.ts'

export const Route = createFileRoute('/_signed-in/$workspace/projects/$project/')({
  loader: async ({ context, params }) => {
    await context.queryClient.ensureQueryData(
      documentsQuery({ organizationId: context.workspace.id, projectId: params.project }),
    )
  },
  component: Overview,
})

function Overview() {
  const { user } = Route.useRouteContext()
  const { workspace, project } = useProject(Route.useParams())
  return (
    <ProjectOverview key={project.id} project={project} context={{ workspace, userId: user.id }} />
  )
}
