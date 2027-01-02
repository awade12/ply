import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import { readJson } from '@tracker/client'
import type { CreateKeyInput } from '@tracker/contract'
import { api } from '../../../shared/api/client.ts'

const list = api.workspaces[':organizationId'].keys
const refreshMilliseconds = 60_000

export const keysQuery = (organizationId: string) =>
  queryOptions({
    queryKey: ['keys', organizationId],
    queryFn: () => readJson(list.$get({ param: { organizationId } })),
    staleTime: 0,
    refetchInterval: refreshMilliseconds,
  })

export function useKeyChanges(organizationId: string) {
  const client = useQueryClient()
  const onSettled = () => client.invalidateQueries(keysQuery(organizationId))
  const add = useMutation({
    mutationFn: (json: CreateKeyInput) => readJson(list.$post({ param: { organizationId }, json })),
    onSettled,
    gcTime: 0,
  })
  const remove = useMutation({
    mutationFn: (keyId: string) => readJson(api.keys[':keyId'].$delete({ param: { keyId } })),
    onSettled,
  })
  return { add, remove }
}
