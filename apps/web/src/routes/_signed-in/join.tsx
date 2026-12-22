import { createFileRoute, notFound } from '@tanstack/react-router'
import { z } from 'zod'
import { JoinPage } from '../../features/account/invite/join-page.tsx'

export const Route = createFileRoute('/_signed-in/join')({
  validateSearch: z.object({ invite: z.string().catch('') }),
  beforeLoad: ({ search }) => {
    if (!search.invite) throw notFound()
  },
  component: Join,
})

function Join() {
  const { user } = Route.useRouteContext()
  const { invite } = Route.useSearch()
  return <JoinPage inviteId={invite} email={user.email} />
}
