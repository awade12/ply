import { createFileRoute, redirect } from '@tanstack/react-router'
import { sessionQuery } from '../features/account/session-query.ts'
import { LandingScreen } from '../features/landing/landing-screen.tsx'
import { workspacesQuery } from '../features/team/workspace-queries.ts'

export const Route = createFileRoute('/')({
  beforeLoad: async ({ context: { queryClient } }) => {
    const { data } = await queryClient.ensureQueryData(sessionQuery)
    if (!data) return queryClient.removeQueries(sessionQuery)
    const workspaces = await queryClient.fetchQuery(workspacesQuery)
    const workspace = workspaces.find(({ teams }) => teams.length > 0)
    if (!workspace) throw redirect({ to: '/create-team' })
    throw redirect({ to: '/$workspace/your-move', params: { workspace: workspace.slug } })
  },
  component: LandingScreen,
})
