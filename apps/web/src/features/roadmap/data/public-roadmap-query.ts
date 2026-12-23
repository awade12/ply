import { queryOptions } from '@tanstack/react-query'
import { api, readJson } from '../../../shared/api/client.ts'

const loadRoadmap = (workspace: string, team: string) =>
  readJson(api.roadmaps[':workspace'][':team'].$get({ param: { workspace, team } }))

export type PublicRoadmap = Awaited<ReturnType<typeof loadRoadmap>>

export const publicRoadmapQuery = (workspace: string, team: string) =>
  queryOptions({
    queryKey: ['public-roadmap', workspace, team],
    queryFn: () => loadRoadmap(workspace, team),
    staleTime: 0,
  })
