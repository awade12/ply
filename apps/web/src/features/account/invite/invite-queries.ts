import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { readJson } from '@tracker/client'
import { api } from '../../../shared/api/client.ts'
import { workspacesQuery } from '../../team/workspace-queries.ts'

const route = api.invites[':inviteId']

export const inviteQuery = (inviteId: string) =>
  queryOptions({
    queryKey: ['invite', inviteId],
    queryFn: () => readJson(route.$get({ param: { inviteId } })),
    retry: false,
    staleTime: 0,
  })

export function useAcceptInvite(inviteId: string) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  return useMutation({
    mutationFn: () => readJson(route.accept.$post({ param: { inviteId } })),
    onSuccess: async ({ slug }) => {
      await queryClient.invalidateQueries(workspacesQuery)
      await navigate({ to: '/$workspace/your-move', params: { workspace: slug } })
    },
  })
}
