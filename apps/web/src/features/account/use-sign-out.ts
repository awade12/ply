import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { authClient } from '../../shared/api/auth-client.ts'
import { turnOffDevice } from '../notification/push-device.ts'
import type { ReturnSearch } from './return/return-path.ts'

export function useSignOut(search: ReturnSearch = {}) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  return async () => {
    await turnOffDevice().catch(() => undefined)
    await authClient.signOut()
    queryClient.clear()
    await navigate({ to: '/sign-in', search })
  }
}
