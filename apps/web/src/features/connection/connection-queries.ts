import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import { readJson } from '@tracker/client'
import type { AllowAppInput } from '@tracker/contract'
import { api } from '../../shared/api/client.ts'

const list = api.workspaces[':organizationId'].connections

export const connectionsQuery = (organizationId: string) =>
  queryOptions({
    queryKey: ['connections', organizationId],
    queryFn: () => readJson(list.$get({ param: { organizationId } })),
    staleTime: 0,
  })

export const appRequestQuery = (request: string) =>
  queryOptions({
    queryKey: ['app-request', request],
    queryFn: () => readJson(api.connect[':request'].$get({ param: { request } })),
  })

export function useAnswerApp() {
  return useMutation({
    mutationFn: (json: AllowAppInput) => readJson(api.connect.$post({ json })),
    onSuccess: ({ url }) => window.location.assign(url),
  })
}

export function useDisconnectApp(organizationId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (connectionId: string) =>
      readJson(api.connections[':connectionId'].$delete({ param: { connectionId } })),
    onSettled: () => client.invalidateQueries(connectionsQuery(organizationId)),
  })
}
