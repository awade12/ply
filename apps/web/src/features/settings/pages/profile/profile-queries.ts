import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import { readJson } from '@tracker/client'
import { authClient } from '../../../../shared/api/auth-client.ts'
import { api } from '../../../../shared/api/client.ts'

export const devicesQuery = queryOptions({
  queryKey: ['devices'],
  queryFn: () => readJson(api.devices.$get()),
  staleTime: 0,
})

export function useSignOutOthers() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const { error } = await authClient.revokeOtherSessions()
      if (error) throw new Error(error.message ?? 'They were not signed out. Try again.')
    },
    onSuccess: () => queryClient.invalidateQueries(devicesQuery),
  })
}

export function useChangeEmail() {
  return useMutation({
    mutationFn: async (newEmail: string) => {
      const callbackURL = window.location.pathname
      const { error } = await authClient.changeEmail({ newEmail, callbackURL })
      if (error) throw new Error(error.message ?? 'The email was not sent. Try again.')
    },
  })
}
