// Reminders come in the morning, so the server has to know where that is.
import { useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import { notificationsQuery, useNotifications } from './notification-queries.ts'

const { timeZone } = Intl.DateTimeFormat().resolvedOptions()

export function useTimeZone() {
  const { data } = useQuery(notificationsQuery)
  const { change } = useNotifications()
  const isNew = data !== undefined && data.timeZone !== timeZone
  useEffect(() => {
    if (isNew) change.mutate({ timeZone })
  }, [isNew, change.mutate])
}
