// A failed change is only worth an alert while someone is signed in. Signing out empties the cache first.
import { MutationCache, QueryClient } from '@tanstack/react-query'
import { Alert } from 'react-native'
import { canTryAgain } from '../offline/send-later.ts'

const maxRetries = 2
const week = 7 * 24 * 60 * 60 * 1000

export function createQueryClient() {
  const mutationCache = new MutationCache({
    onError: (error, _input, _saved, mutation) => {
      const { mutationKey, meta } = mutation.options
      const isHere = mutationCache.getAll().some((one) => one.mutationId === mutation.mutationId)
      if (!mutationKey || !isHere) return
      Alert.alert(String(meta?.failed ?? "That wasn't saved"), error.message)
    },
  })
  return new QueryClient({
    mutationCache,
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        gcTime: week,
        networkMode: 'always',
        refetchOnReconnect: true,
        retry: (failures, error) => canTryAgain(error) && failures < maxRetries,
      },
      mutations: { networkMode: 'always' },
    },
  })
}
