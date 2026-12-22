import { createFileRoute } from '@tanstack/react-router'
import { projectsQuery } from '../../../../features/project/projects-query.ts'
import { useWorkspace } from '../../../../features/team/use-workspace.ts'
import { templatesQuery } from '../../../../features/template/template-queries.ts'
import { TemplatesPage } from '../../../../features/template/templates-page.tsx'

export const Route = createFileRoute('/_signed-in/$workspace/settings/templates')({
  loader: ({ context: { queryClient, workspace } }) =>
    Promise.all([
      queryClient.ensureQueryData(templatesQuery(workspace.id)),
      queryClient.ensureQueryData(projectsQuery(workspace.id)),
    ]),
  component: Settings,
})

function Settings() {
  const { user } = Route.useRouteContext()
  const workspace = useWorkspace(Route.useParams().workspace)
  return <TemplatesPage context={{ workspace, userId: user.id }} />
}
