// What was on screen is kept on the phone, so the app opens with it even when the server can't be reached.
import { type DehydratedState, dehydrate, hydrate, type QueryClient } from '@tanstack/react-query'
import Constants from 'expo-constants'
import { AppState } from 'react-native'
import { z } from 'zod'
import { findReadingFolder, openFile } from './saved-file.ts'

const pause = 2_000
const maxAge = 14 * 24 * 60 * 60 * 1000
const passingKeys = ['search']
const version = Constants.expoConfig?.version ?? ''
const savedReading = z.object({
  version: z.literal(version),
  state: z.custom<DehydratedState>(Boolean),
})

export function openReading(client: QueryClient, address: string) {
  const file = openFile(findReadingFolder(), address)
  const saved = savedReading.safeParse(file.read())
  if (saved.success) hydrate(client, saved.data.state)

  function save() {
    const oldest = Date.now() - maxAge
    const state = dehydrate(client, {
      shouldDehydrateMutation: () => false,
      shouldDehydrateQuery: ({ queryKey, state: { data, dataUpdatedAt } }) =>
        data !== undefined && dataUpdatedAt > oldest && !passingKeys.includes(String(queryKey[0])),
    })
    file.write({ version, state })
  }

  function keep() {
    let timer: ReturnType<typeof setTimeout> | undefined
    const saveNow = () => {
      if (!timer) return
      clearTimeout(timer)
      timer = undefined
      save()
    }
    const unsubscribe = client.getQueryCache().subscribe(({ type }) => {
      if (type === 'updated') timer ??= setTimeout(saveNow, pause)
    })
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'background') saveNow()
    })
    return () => {
      clearTimeout(timer)
      unsubscribe()
      appState.remove()
    }
  }

  return { keep, erase: file.erase }
}
