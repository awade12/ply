// While the app is closed, the iPhone wakes it now and then to count again. It decides itself how often.
import { ApiError, readJson } from '@tracker/client'
import { isRunningInExpoGo } from 'expo'
import * as SecureStore from 'expo-secure-store'
import { z } from 'zod'
import { createApi } from '../../shared/data/server/create-api.ts'
import { readSession } from '../account/session.tsx'
import { hideCount, showCount } from './show-count.ts'

const taskName = 'refresh-count'
const storageKey = 'widget'
const minMinutes = 15
const savedPlace = z.object({ organizationId: z.string(), userId: z.string() })

type Place = z.infer<typeof savedPlace>

async function countAgain() {
  const session = readSession()
  const saved = SecureStore.getItem(storageKey)
  if (!session || !saved) return
  const { organizationId, userId } = savedPlace.parse(JSON.parse(saved))
  try {
    const counts = await readJson(
      createApi(session).moves[':organizationId'].counts.$get({ param: { organizationId } }),
    )
    await showCount(counts.find(({ holderId }) => holderId === userId)?.issueCount ?? 0)
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) await hideCount()
    else throw error
  }
}

export async function defineRefresh() {
  if (isRunningInExpoGo()) return
  const { defineTask } = await import('expo-task-manager')
  const { BackgroundTaskResult } = await import('expo-background-task')
  defineTask(taskName, () =>
    countAgain().then(
      () => BackgroundTaskResult.Success,
      () => BackgroundTaskResult.Failed,
    ),
  )
}

export async function startRefresh(place: Place) {
  if (isRunningInExpoGo()) return
  SecureStore.setItem(storageKey, JSON.stringify(place), {
    keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
  })
  const { registerTaskAsync } = await import('expo-background-task')
  await registerTaskAsync(taskName, { minimumInterval: minMinutes })
}

export async function stopRefresh() {
  if (isRunningInExpoGo()) return
  await SecureStore.deleteItemAsync(storageKey)
  const { unregisterTaskAsync } = await import('expo-background-task')
  await unregisterTaskAsync(taskName)
}
