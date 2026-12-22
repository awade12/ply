import { createFileRoute, notFound } from '@tanstack/react-router'
import { z } from 'zod'
import { AllowPage } from '../../features/connection/allow-page.tsx'
import { appRequestQuery } from '../../features/connection/connection-queries.ts'

export const Route = createFileRoute('/_signed-in/connect')({
  validateSearch: z.object({ request: z.string().catch('') }),
  loaderDeps: ({ search }) => search,
  loader: async ({ context, deps: { request } }) => {
    if (!request) throw notFound()
    await context.queryClient.ensureQueryData(appRequestQuery(request))
  },
  component: Connect,
})

function Connect() {
  const { user, workspaces } = Route.useRouteContext()
  const { request } = Route.useSearch()
  return <AllowPage request={request} email={user.email} workspaces={workspaces} />
}
