import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import { readJson } from '@tracker/client'
import type { UpdateAssistantInput } from '@tracker/contract'
import { api } from '../../shared/api/client.ts'

const route = api.workspaces[':organizationId'].assistant

export const assistantQuery = (organizationId: string) =>
  queryOptions({
    queryKey: ['assistant', organizationId],
    queryFn: () => readJson(route.$get({ param: { organizationId } })),
    staleTime: 0,
  })

export const chatQuery = (organizationId: string) =>
  queryOptions({
    queryKey: ['assistant-chat', organizationId],
    queryFn: () => readJson(route.chat.$get({ param: { organizationId } })),
    staleTime: Number.POSITIVE_INFINITY,
  })

export const startNewChat = (organizationId: string) =>
  readJson(route.chat.$delete({ param: { organizationId } }))

export function useAssistantChanges(organizationId: string) {
  const client = useQueryClient()
  const param = { organizationId }
  const onSuccess = (settings: Awaited<ReturnType<typeof loadSettings>>) =>
    client.setQueryData(assistantQuery(organizationId).queryKey, settings)
  const loadSettings = () => readJson(route.$get({ param }))
  const connect = useMutation({
    mutationFn: (key: string) => readJson(route.key.$put({ param, json: { key } })),
    onSuccess,
    gcTime: 0,
  })
  const disconnect = useMutation({
    mutationFn: () => readJson(route.key.$delete({ param })),
    onSuccess,
  })
  const change = useMutation({
    mutationFn: (json: UpdateAssistantInput) => readJson(route.$patch({ param, json })),
    onSuccess,
  })
  return { connect, disconnect, change }
}
