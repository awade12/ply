import { useQuery } from '@tanstack/react-query'
import { createFileRoute, notFound } from '@tanstack/react-router'
import { publicRoadmapQuery } from '../../../features/roadmap/data/public-roadmap-query.ts'
import { PublicRoadmapScreen } from '../../../features/roadmap/public/public-roadmap-screen.tsx'
import { ApiError } from '../../../shared/api/client.ts'

export const Route = createFileRoute('/roadmap/$workspace/$team')({
  loader: async ({ context, params }) => {
    const query = publicRoadmapQuery(params.workspace, params.team)
    try {
      return await context.queryClient.fetchQuery(query)
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) throw notFound()
      throw error
    }
  },
  component: PublicRoadmapPage,
})

function PublicRoadmapPage() {
  const { workspace, team } = Route.useParams()
  const loaded = Route.useLoaderData()
  const { data = loaded } = useQuery(publicRoadmapQuery(workspace, team))
  return <PublicRoadmapScreen roadmap={data} />
}
