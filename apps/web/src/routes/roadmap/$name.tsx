import { useQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import {
  findRoadmap,
  publicRoadmapQuery,
} from '../../features/roadmap/data/public-roadmap-query.ts'
import { PublicRoadmapScreen } from '../../features/roadmap/public/public-roadmap-screen.tsx'

export const Route = createFileRoute('/roadmap/$name')({
  loader: ({ context, params }) =>
    findRoadmap(context.queryClient.fetchQuery(publicRoadmapQuery(params.name))),
  component: PublicRoadmapPage,
})

function PublicRoadmapPage() {
  const loaded = Route.useLoaderData()
  const { data = loaded } = useQuery(publicRoadmapQuery(Route.useParams().name))
  return <PublicRoadmapScreen roadmap={data} />
}
