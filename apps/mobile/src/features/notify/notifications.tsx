// Signing in again or getting a new phone changes who a message reaches, so the phone says where it is each time the app starts.
// Reminders come in the morning, so the server has to know where that is too.
import { readJson } from '@tracker/client'
import { router } from 'expo-router'
import { useEffect, useEffectEvent } from 'react'
import { useWork } from '../../shared/data/work.tsx'
import { openLink } from '../../shared/writing/open-link.ts'
import { addPhone, removePhone, watchTaps } from './phone-messages.ts'
import { useNotifications } from './use-notifications.ts'

const here = Intl.DateTimeFormat().resolvedOptions().timeZone

export function Notifications() {
  const { api, session, workspace, workspaces, chooseWorkspace } = useWork()
  const { permission, timeZone } = useNotifications()
  const isNew = timeZone !== undefined && timeZone !== here

  const openMessage = useEffectEvent((url: string) => {
    const { pathname } = new URL(url)
    const place = workspaces.find(({ slug }) => pathname.startsWith(`/${slug}/`))
    if (place && place.id !== workspace.id) chooseWorkspace(place.id)
    if (pathname.endsWith('/your-move')) router.dismissTo('/')
    else openLink(pathname, session.address)
  })

  useEffect(() => {
    const watching = watchTaps((url) => openMessage(url))
    return () => void watching.then((stop) => stop())
  }, [])

  useEffect(() => {
    if (permission === 'allowed') void addPhone(api).catch(console.warn)
  }, [api, permission])

  useEffect(() => {
    if (isNew) {
      void readJson(api.notifications.$patch({ json: { timeZone: here } })).catch(console.warn)
    }
  }, [api, isNew])

  useEffect(() => () => void removePhone(), [])
  return null
}
