import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import { readJson } from '@tracker/client'
import type { CreateWebhookInput, UpdateWebhookInput } from '@tracker/contract'
import type { InferResponseType } from 'hono/client'
import { api } from '../../../shared/api/client.ts'

const list = api.workspaces[':organizationId'].webhooks
const one = api.webhooks[':webhookId']
const refreshMilliseconds = 10_000

export type Webhook = InferResponseType<typeof list.$get, 200>[number]
export type Delivery = Webhook['deliveries'][number]

export const webhooksQuery = (organizationId: string) =>
  queryOptions({
    queryKey: ['webhooks', organizationId],
    queryFn: () => readJson(list.$get({ param: { organizationId } })),
    staleTime: 0,
    refetchInterval: refreshMilliseconds,
  })

export function useCreateWebhook(organizationId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (json: CreateWebhookInput) =>
      readJson(list.$post({ param: { organizationId }, json })),
    onSuccess: () => client.invalidateQueries(webhooksQuery(organizationId)),
  })
}

export function useWebhookChanges(organizationId: string, webhookId: string) {
  const client = useQueryClient()
  const param = { webhookId }
  const onSettled = () => client.invalidateQueries(webhooksQuery(organizationId))
  const change = useMutation({
    mutationFn: (json: UpdateWebhookInput) => readJson(one.$patch({ param, json })),
    onSettled,
  })
  const remove = useMutation({ mutationFn: () => readJson(one.$delete({ param })), onSettled })
  const test = useMutation({ mutationFn: () => readJson(one.test.$post({ param })) })
  const showSecret = useMutation({
    mutationFn: () => readJson(one.secret.$get({ param })),
    gcTime: 0,
  })
  return { change, remove, test, showSecret }
}
