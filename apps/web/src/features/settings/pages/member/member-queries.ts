import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import { readJson } from '@tracker/client'
import type { MemberRole, SendInviteInput } from '@tracker/contract'
import { api } from '../../../../shared/api/client.ts'
import { workspacesQuery } from '../../../team/workspace-queries.ts'
import { membersQuery } from '../../settings-queries.ts'

const route = api.workspaces[':organizationId']

const loadInvites = (organizationId: string) =>
  readJson(route.invites.$get({ param: { organizationId } }))

export const invitesQuery = (organizationId: string) =>
  queryOptions({
    queryKey: ['invites', organizationId],
    queryFn: () => loadInvites(organizationId),
    staleTime: 0,
  })

export type Invite = Awaited<ReturnType<typeof loadInvites>>[number]

export function useMemberChanges(organizationId: string) {
  const queryClient = useQueryClient()
  const onSuccess = () =>
    Promise.all([
      queryClient.invalidateQueries(membersQuery(organizationId)),
      queryClient.invalidateQueries(workspacesQuery),
    ])
  const changeRole = useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: MemberRole }) =>
      readJson(
        route.members[':userId'].$patch({ param: { organizationId, userId }, json: { role } }),
      ),
    onSuccess,
  })
  const changeTeams = useMutation({
    mutationFn: ({ userId, teamIds }: { userId: string; teamIds: string[] | null }) =>
      readJson(
        route.members[':userId'].teams.$put({
          param: { organizationId, userId },
          json: { teamIds },
        }),
      ),
    onSuccess,
  })
  const remove = useMutation({
    mutationFn: (userId: string) =>
      readJson(route.members[':userId'].$delete({ param: { organizationId, userId } })),
    onSuccess,
  })
  return { changeRole, changeTeams, remove }
}

export const useMemberEmail = (organizationId: string) =>
  useMutation({
    mutationFn: ({ userId, email }: { userId: string; email: string }) =>
      readJson(
        route.members[':userId'].email.$put({ param: { organizationId, userId }, json: { email } }),
      ),
  })

export function useInviteChanges(organizationId: string) {
  const queryClient = useQueryClient()
  const onSuccess = () => queryClient.invalidateQueries(invitesQuery(organizationId))
  const send = useMutation({
    mutationFn: (json: SendInviteInput) =>
      readJson(route.invites.$post({ param: { organizationId }, json })),
    onSuccess,
  })
  const cancel = useMutation({
    mutationFn: (inviteId: string) =>
      readJson(route.invites[':inviteId'].$delete({ param: { organizationId, inviteId } })),
    onSuccess,
  })
  return { send, cancel }
}
