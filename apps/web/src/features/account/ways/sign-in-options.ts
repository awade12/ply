import { queryOptions } from '@tanstack/react-query'
import { readJson } from '@tracker/client'
import { api } from '../../../shared/api/client.ts'

export const signInOptionsQuery = queryOptions({
  queryKey: ['sign-in-options'],
  queryFn: () => readJson(api['sign-in-options'].$get()),
})
