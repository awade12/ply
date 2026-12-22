import { createFileRoute, Outlet, redirect } from '@tanstack/react-router'
import { readReturnSearch } from '../features/account/return/return-path.ts'
import { sessionQuery } from '../features/account/session-query.ts'
import { workspacesQuery } from '../features/team/workspace-queries.ts'
import { UpdateMessage } from '../features/version/update-message.tsx'

export const Route = createFileRoute('/_signed-in')({
  beforeLoad: async ({ context, location }) => {
    const { data } = await context.queryClient.ensureQueryData(sessionQuery)
    if (!data) {
      context.queryClient.removeQueries(sessionQuery)
      const search = readReturnSearch(location.searchStr)
      throw redirect({ to: search.invite ? '/sign-up' : '/sign-in', search })
    }
    const workspaces = await context.queryClient.fetchQuery(workspacesQuery)
    return { user: data.user, workspaces }
  },
  component: SignedIn,
})

function SignedIn() {
  return (
    <>
      <Outlet />
      <UpdateMessage />
    </>
  )
}
