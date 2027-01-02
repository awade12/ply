import { queryOptions, useMutation, useQueryClient } from '@tanstack/react-query'
import { readJson } from '@tracker/client'
import type { NotificationInput } from '@tracker/contract'
import { api } from '../../shared/api/client.ts'
import { canPush, findSubscription, turnOffDevice, turnOnDevice, usesKey } from './push-device.ts'

const route = api.notifications

export const notificationsQuery = queryOptions({
  queryKey: ['notifications'],
  queryFn: async () => {
    const [{ endpoints, ...settings }, subscription] = await Promise.all([
      readJson(route.$get()),
      findSubscription(),
    ])
    const isOn =
      subscription !== null &&
      endpoints.includes(subscription.endpoint) &&
      usesKey(subscription, settings.publicKey)
    const isBlocked = canPush() && Notification.permission === 'denied'
    return { ...settings, isOn, isBlocked, canPush: canPush() }
  },
  staleTime: 0,
})

export function useNotifications() {
  const client = useQueryClient()
  const onSettled = () => client.invalidateQueries(notificationsQuery)
  const turnOn = useMutation({ mutationFn: turnOnDevice, onSettled })
  const turnOff = useMutation({ mutationFn: turnOffDevice, onSettled })
  const change = useMutation({
    mutationFn: (json: NotificationInput) => readJson(route.$patch({ json })),
    onSettled,
  })
  return { turnOn, turnOff, change }
}
