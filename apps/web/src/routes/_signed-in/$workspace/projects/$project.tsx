import { createFileRoute, notFound, Outlet } from '@tanstack/react-router'
import { projectIssuesQuery } from '../../../../features/issue/data/issue-queries.ts'
import { projectsQuery } from '../../../../features/project/projects-query.ts'

export const Route = createFileRoute('/_signed-in/$workspace/projects/$project')({
  loader: async ({ context, params }) => {
    const { queryClient, workspace } = context
    const projects = await queryClient.ensureQueryData(projectsQuery(workspace.id))
    if (!projects.some(({ id }) => id === params.project)) throw notFound()
    await queryClient.ensureQueryData(projectIssuesQuery(params.project))
  },
  component: Outlet,
})
