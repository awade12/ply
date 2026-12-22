import { createFileRoute } from '@tanstack/react-router'
import { ProjectsScreen } from '../../../../features/project/list/projects-screen.tsx'
import { projectsQuery } from '../../../../features/project/projects-query.ts'
import { useWorkspace } from '../../../../features/team/use-workspace.ts'

export const Route = createFileRoute('/_signed-in/$workspace/projects/')({
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(projectsQuery(context.workspace.id))
  },
  component: () => <ProjectsScreen workspace={useWorkspace(Route.useParams().workspace)} />,
})
