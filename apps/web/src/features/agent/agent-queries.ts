import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import { readJson } from '@tracker/client'
import type { CreateAgentInput, UpdateAgentInput } from '@tracker/contract'
import { api } from '../../shared/api/client.ts'

const list = api.workspaces[':organizationId'].agents
const route = api.agents[':agentId']
const refreshMilliseconds = 60_000

const loadAgents = (organizationId: string) => readJson(list.$get({ param: { organizationId } }))

export const agentsQuery = (organizationId: string) =>
  queryOptions({
    queryKey: ['agents', organizationId],
    queryFn: () => loadAgents(organizationId),
    staleTime: 0,
    refetchInterval: refreshMilliseconds,
  })

export type Agent = Awaited<ReturnType<typeof loadAgents>>[number]

export function useAgentChanges(organizationId: string) {
  const client = useQueryClient()
  const onSuccess = () =>
    Promise.all(
      [['agents'], ['workspaces'], ['issues'], ['issue'], ['moves']].map((queryKey) =>
        client.invalidateQueries({ queryKey }),
      ),
    )
  const add = useMutation({
    mutationFn: (json: CreateAgentInput) =>
      readJson(list.$post({ param: { organizationId }, json })),
    onSuccess,
  })
  const edit = useMutation({
    mutationFn: ({ agentId, ...json }: UpdateAgentInput & { agentId: string }) =>
      readJson(route.$patch({ param: { agentId }, json })),
    onSuccess,
  })
  const replaceKey = useMutation({
    mutationFn: (agentId: string) => readJson(route.key.$post({ param: { agentId } })),
    onSuccess,
  })
  const disconnect = useMutation({
    mutationFn: (agentId: string) => readJson(route.key.$delete({ param: { agentId } })),
    onSuccess,
  })
  return { add, edit, replaceKey, disconnect }
}
