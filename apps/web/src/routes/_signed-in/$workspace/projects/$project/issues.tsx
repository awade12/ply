import { createFileRoute } from '@tanstack/react-router'
import { viewSearch } from '../../../../../features/issue/view/view-search.ts'
import { ProjectIssues } from '../../../../../features/project/page/project-issues.tsx'
import { useProject } from '../../../../../features/project/use-project.ts'

export const Route = createFileRoute('/_signed-in/$workspace/projects/$project/issues')({
  validateSearch: viewSearch,
  component: Issues,
})

function Issues() {
  const { user } = Route.useRouteContext()
  const navigate = Route.useNavigate()
  const { workspace, project } = useProject(Route.useParams())
  return (
    <ProjectIssues
      key={project.id}
      project={project}
      context={{ workspace, userId: user.id }}
      search={Route.useSearch()}
      onSearch={(search) => navigate({ search, replace: true })}
    />
  )
}
