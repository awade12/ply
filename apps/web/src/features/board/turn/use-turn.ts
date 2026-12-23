import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { changeTurn, turnQuery } from './turn-query.ts'

export function useTurn(documentId: string, userId: string) {
  const client = useQueryClient()
  const query = turnQuery(documentId)
  const { data } = useQuery(query)
  const turn = data?.turn ?? null
  const isMine = turn?.holderId === userId
  const change = useMutation({
    mutationFn: (chosen: 'take' | 'ask' | 'pass') => changeTurn(documentId, chosen),
    onSuccess: (latest) => client.setQueryData(query.queryKey, latest),
    onError: () => client.invalidateQueries({ queryKey: query.queryKey }),
  })

  return {
    turn,
    isMine,
    isWatching: turn !== null && !isMine,
    isChanging: change.isPending,
    ask: () => change.mutate('ask'),
    pass: () => change.mutate('pass'),
    start() {
      if (!turn && !change.isPending) change.mutate('take')
    },
  }
}
