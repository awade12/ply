import { queryOptions } from '@tanstack/react-query'
import { authClient } from '../../shared/api/auth-client.ts'

export const sessionQuery = queryOptions({
  queryKey: ['session'],
  queryFn: () => authClient.getSession(),
})
