import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { CreateTeamForm } from '../../features/team/create-team-form.tsx'

export const Route = createFileRoute('/_signed-in/create-team')({
  validateSearch: z.object({ workspace: z.string().optional().catch(undefined) }),
  component: CreateTeam,
})

function CreateTeam() {
  const { workspaces } = Route.useRouteContext()
  const { workspace: slug } = Route.useSearch()
  const workspace = workspaces.find((candidate) => candidate.slug === slug) ?? workspaces[0]
  return <CreateTeamForm workspace={workspace} />
}
