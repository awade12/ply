import { queryOptions } from '@tanstack/react-query'
import { notFound } from '@tanstack/react-router'
import { ApiError, readJson } from '@tracker/client'
import { api } from '../../../shared/api/client.ts'

const loadRoadmap = (name: string) => readJson(api.roadmaps[':name'].$get({ param: { name } }))

const loadTeamRoadmap = (workspace: string, team: string) =>
  readJson(api.roadmaps[':workspace'][':team'].$get({ param: { workspace, team } }))

export type PublicRoadmap = Awaited<ReturnType<typeof loadRoadmap>>

export const publicRoadmapQuery = (name: string) =>
  queryOptions({
    queryKey: ['public-roadmap', name],
    queryFn: () => loadRoadmap(name),
    staleTime: 0,
  })

export const teamRoadmapQuery = (workspace: string, team: string) =>
  queryOptions({
    queryKey: ['public-roadmap', workspace, team],
    queryFn: () => loadTeamRoadmap(workspace, team),
    staleTime: 0,
  })

export async function findRoadmap(loading: Promise<PublicRoadmap>) {
  try {
    return await loading
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) throw notFound()
    throw error
  }
}
