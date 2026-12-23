// One Postgres LISTEN per server, shared by every open browser.
// A closed page can say goodbye twice, and must not take the page opened after it along.
import { type LiveEvent, liveEvent } from '@tracker/contract'
import type { Connection } from '@tracker/database'

type Listener = (event: LiveEvent) => void

export const eventChannel = 'tracker_event'

export async function createEventFeed(connection: Connection) {
  const listeners = new Map<string, Set<Listener>>()
  const watchers = new Set<Listener>()

  await connection.listen(eventChannel, (payload) => {
    const event = liveEvent.parse(JSON.parse(payload))
    for (const watcher of watchers) watcher(event)
    for (const listener of listeners.get(event.organizationId) ?? []) listener(event)
  })

  return {
    subscribeToAll(watcher: Listener) {
      watchers.add(watcher)
      return () => watchers.delete(watcher)
    },
    subscribe(organizationId: string, listener: Listener) {
      const group = listeners.get(organizationId) ?? new Set()
      listeners.set(organizationId, group.add(listener))
      return () => {
        group.delete(listener)
        const isLast = group.size === 0 && listeners.get(organizationId) === group
        if (isLast) listeners.delete(organizationId)
      }
    },
  }
}

export type EventFeed = Awaited<ReturnType<typeof createEventFeed>>
