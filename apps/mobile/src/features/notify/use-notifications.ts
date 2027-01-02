import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { readJson } from '@tracker/client'
import { useEffect } from 'react'
import { AppState, Linking } from 'react-native'
import { useWork } from '../../shared/data/work.tsx'
import { askPermission, readPermission } from './phone-messages.ts'

const queryKey = ['notifications']

export function useNotifications() {
  const { api } = useWork()
  const client = useQueryClient()
  const { data } = useQuery({
    queryKey,
    queryFn: async () => {
      const [{ canReachPhones, timeZone }, permission] = await Promise.all([
        readJson(api.notifications.$get()),
        readPermission(),
      ])
      return { canReachPhones, timeZone, permission }
    },
  })
  const reload = () => client.invalidateQueries({ queryKey })
  const ask = useMutation({ mutationFn: askPermission, onSettled: reload })

  useEffect(() => {
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') void client.invalidateQueries({ queryKey })
    })
    return () => appState.remove()
  }, [client])

  return {
    permission: data?.canReachPhones ? data.permission : undefined,
    timeZone: data?.timeZone,
    turnOn: () => (data?.permission === 'not-asked' ? ask.mutate() : void Linking.openSettings()),
  }
}
