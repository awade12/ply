import { queryOptions } from '@tanstack/react-query'
import { readJson } from '@tracker/client'
import { api } from '../../../shared/api/client.ts'

const route = api.documents[':documentId'].turn

const loadTurn = (documentId: string) => readJson(route.$get({ param: { documentId } }))

export type Turn = NonNullable<Awaited<ReturnType<typeof loadTurn>>['turn']>

export const turnQuery = (documentId: string) =>
  queryOptions({
    queryKey: ['turn', documentId],
    queryFn: () => loadTurn(documentId),
    staleTime: 0,
    refetchInterval: ({ state }) => {
      const turn = state.data?.turn
      return turn ? Math.max(turn.secondsLeft, 0) * 1000 + 500 : false
    },
  })

export const changeTurn = (documentId: string, change: 'take' | 'ask' | 'pass') =>
  readJson(route[':change'].$post({ param: { documentId, change } }))
