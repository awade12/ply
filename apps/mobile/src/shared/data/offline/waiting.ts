// Changes that weren't sent yet survive closing the app. Every kind must be registered before they're read back.
import { type DehydratedState, dehydrate, hydrate, type QueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import type { SavedFile } from './saved-file.ts'
import { listWaiting } from './send-later.ts'

const savedChanges = z.custom<DehydratedState>(
  (value) => z.object({ mutations: z.array(z.object()) }).safeParse(value).success,
)

export function keepWaiting(client: QueryClient, file: SavedFile) {
  const saved = savedChanges.safeParse(file.read())
  if (saved.success && listWaiting(client).length === 0) hydrate(client, saved.data)
  let last = ''

  function save() {
    const waiting = listWaiting(client)
    const { mutations } = dehydrate(client, {
      shouldDehydrateQuery: () => false,
      shouldDehydrateMutation: (mutation) => waiting.some((one) => one === mutation),
    })
    const paused = { context: undefined, failureCount: 0, failureReason: null, isPaused: true }
    const kept = mutations.map((one) => ({ ...one, state: { ...one.state, ...paused } }))
    const next = JSON.stringify(kept)
    if (next === last) return
    last = next
    if (kept.length > 0) file.write({ mutations: kept, queries: [] })
    else file.erase()
  }

  const unsubscribe = client.getMutationCache().subscribe(save)
  void client.resumePausedMutations()
  return unsubscribe
}
