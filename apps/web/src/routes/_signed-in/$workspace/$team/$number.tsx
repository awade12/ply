import { createFileRoute, notFound } from '@tanstack/react-router'
import { issueQuery } from '../../../../features/issue/data/issue-queries.ts'
import { IssuePage } from '../../../../features/issue/detail/issue-page.tsx'
import { findTeam, useWorkspace } from '../../../../features/team/use-workspace.ts'
import { ApiError } from '../../../../shared/api/client.ts'

export const Route = createFileRoute('/_signed-in/$workspace/$team/$number')({
  loader: async ({ context, params }) => {
    const team = findTeam(context.workspace, params.team)
    try {
      await context.queryClient.ensureQueryData(issueQuery(team.id, params.number))
    } catch (error) {
      if (error instanceof ApiError && [400, 404].includes(error.status)) throw notFound()
      throw error
    }
  },
  component: OneIssue,
})

function OneIssue() {
  const { user } = Route.useRouteContext()
  const params = Route.useParams()
  const workspace = useWorkspace(params.workspace)
  return (
    <IssuePage
      key={params.number}
      number={params.number}
      team={findTeam(workspace, params.team)}
      context={{ workspace, userId: user.id }}
    />
  )
}
