// Waits a moment before telling anyone, so ten issues passed at once make one message,
// and an issue taken straight back makes none.
import type { LiveEvent } from '@tracker/contract'
import type { EventFeed } from '../live/event-feed.ts'

type Collector<Item> = {
  feed: EventFeed
  waitMilliseconds: number
  choose: (event: LiveEvent) => Item | null
  tellPeople: (items: Item[]) => Promise<void>
}

export function collectEvents<Item>(collector: Collector<Item>) {
  const { feed, waitMilliseconds, choose, tellPeople } = collector
  let waiting: Item[] = []
  let timer: NodeJS.Timeout | undefined

  async function finishWaiting() {
    timer = undefined
    const items = waiting
    waiting = []
    await tellPeople(items).catch(console.error)
  }

  const unsubscribe = feed.subscribeToAll((event: LiveEvent) => {
    const item = choose(event)
    if (item === null) return
    waiting.push(item)
    timer ??= setTimeout(() => void finishWaiting(), waitMilliseconds)
  })

  return async () => {
    unsubscribe()
    if (!timer) return
    clearTimeout(timer)
    await finishWaiting()
  }
}
