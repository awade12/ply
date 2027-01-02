import { queryOptions } from '@tanstack/react-query'
import { readJson } from '@tracker/client'
import { api } from '../../shared/api/client.ts'

const loadMoves = (organizationId: string) =>
  readJson(api.moves[':organizationId'].$get({ param: { organizationId } }))

export const movesQuery = (organizationId: string) =>
  queryOptions({
    queryKey: ['moves', organizationId],
    queryFn: () => loadMoves(organizationId),
    staleTime: 0,
  })
