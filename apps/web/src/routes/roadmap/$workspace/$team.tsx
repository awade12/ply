import { useQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import {
  findRoadmap,
  teamRoadmapQuery,
} from '../../../features/roadmap/data/public-roadmap-query.ts'
import { PublicRoadmapScreen } from '../../../features/roadmap/public/public-roadmap-screen.tsx'

export const Route = createFileRoute('/roadmap/$workspace/$team')({
  loader: ({ context, params }) =>
    findRoadmap(context.queryClient.fetchQuery(teamRoadmapQuery(params.workspace, params.team))),
  component: TeamRoadmapPage,
})

function TeamRoadmapPage() {
  const { workspace, team } = Route.useParams()
  const loaded = Route.useLoaderData()
  const { data = loaded } = useQuery(teamRoadmapQuery(workspace, team))
  return <PublicRoadmapScreen roadmap={data} />
}
