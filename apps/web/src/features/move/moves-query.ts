import { queryOptions } from '@tanstack/react-query'
import { api, readJson } from '../../shared/api/client.ts'

const loadMoves = (organizationId: string) =>
  readJson(api.moves[':organizationId'].$get({ param: { organizationId } }))

type Moves = Awaited<ReturnType<typeof loadMoves>>
export type Move = Moves['yours'][number]
export type Mention = Moves['mentions'][number]

export const movesQuery = (organizationId: string) =>
  queryOptions({
    queryKey: ['moves', organizationId],
    queryFn: () => loadMoves(organizationId),
    staleTime: 0,
  })
