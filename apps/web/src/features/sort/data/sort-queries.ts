import { queryOptions } from '@tanstack/react-query'
import { readJson } from '@tracker/client'
import { api } from '../../../shared/api/client.ts'

export const unsortedQuery = (teamId: string) =>
  queryOptions({
    queryKey: ['unsorted', teamId],
    queryFn: () => readJson(api.teams[':teamId'].unsorted.$get({ param: { teamId } })),
    staleTime: 0,
  })

export const unsortedCountsQuery = (organizationId: string) =>
  queryOptions({
    queryKey: ['unsorted-counts', organizationId],
    queryFn: () =>
      readJson(api.workspaces[':organizationId'].unsorted.$get({ param: { organizationId } })),
  })

export const holdingQuery = (organizationId: string) =>
  queryOptions({
    queryKey: ['moves', organizationId, 'counts'],
    queryFn: () =>
      readJson(api.moves[':organizationId'].counts.$get({ param: { organizationId } })),
  })
