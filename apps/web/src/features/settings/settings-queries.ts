import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import { readJson } from '@tracker/client'
import type { UpdateTeamInput, UpdateWorkspaceInput } from '@tracker/contract'
import { authClient } from '../../shared/api/auth-client.ts'
import { api } from '../../shared/api/client.ts'
import { sessionQuery } from '../account/session-query.ts'
import { workspacesQuery } from '../team/workspace-queries.ts'

const route = api.workspaces[':organizationId']

export const membersQuery = (organizationId: string) =>
  queryOptions({
    queryKey: ['members', organizationId],
    queryFn: () => readJson(route.members.$get({ param: { organizationId } })),
    staleTime: 0,
  })

export const passkeysQuery = queryOptions({
  queryKey: ['passkeys'],
  queryFn: async () => {
    const { data, error } = await authClient.passkey.listUserPasskeys()
    if (error) throw new Error(error.message)
    return data
  },
})

export function useChangeName() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (name: string) => {
      const { error } = await authClient.updateUser({ name })
      if (error) throw new Error(error.message)
    },
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries(sessionQuery),
        queryClient.invalidateQueries(workspacesQuery),
      ]),
  })
}

export function useChangeWorkspace(organizationId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (json: UpdateWorkspaceInput) =>
      readJson(route.$patch({ param: { organizationId }, json })),
    onSuccess: () => queryClient.invalidateQueries(workspacesQuery),
  })
}

export function useChangeTeam(teamId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (json: UpdateTeamInput) =>
      readJson(api.teams[':teamId'].$patch({ param: { teamId }, json })),
    onSuccess: () => queryClient.invalidateQueries(workspacesQuery),
  })
}

export function usePasskeys() {
  const queryClient = useQueryClient()
  const onSuccess = () => queryClient.invalidateQueries(passkeysQuery)
  const add = useMutation({
    mutationFn: async () => {
      const result = await authClient.passkey.addPasskey()
      if (result?.error) throw new Error('The passkey was not added. Try again.')
    },
    onSuccess,
  })
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await authClient.passkey.deletePasskey({ id })
      if (error) throw new Error(error.message)
    },
    onSuccess,
  })
  return { add, remove }
}
