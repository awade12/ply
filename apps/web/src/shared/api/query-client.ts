import { QueryClient } from '@tanstack/react-query'
import { ApiError } from './client.ts'

const maxRetries = 2

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      retry: (failures, error) => !(error instanceof ApiError) && failures < maxRetries,
    },
  },
})
