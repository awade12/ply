import { queryOptions } from '@tanstack/react-query'
import { api, readJson } from '../../../shared/api/client.ts'

export const signInOptionsQuery = queryOptions({
  queryKey: ['sign-in-options'],
  queryFn: () => readJson(api['sign-in-options'].$get()),
})
