import { MutationObserver, onlineManager, QueryClient } from '@tanstack/react-query'
import { ApiError } from '@tracker/client'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { sendLater } from '../../src/shared/data/offline/send-later.ts'
import { keepWaiting } from '../../src/shared/data/offline/waiting.ts'

const key = ['add-comment']
let saved: string | undefined
const file = {
  read: () => (saved ? JSON.parse(saved) : undefined),
  write: (value: unknown) => {
    saved = JSON.stringify(value)
  },
  erase: () => {
    saved = undefined
  },
}

function openApp(send: (text: string) => Promise<unknown>) {
  const client = new QueryClient()
  client.mount()
  const options = { ...sendLater(client), mutationKey: key, mutationFn: send }
  client.setMutationDefaults(key, options)
  const stop = keepWaiting(client, file)
  const write = (text: string) => {
    void new MutationObserver(client, options).mutate(text).catch(() => undefined)
  }
  return { client, stop, write }
}

beforeEach(() => {
  vi.useFakeTimers()
  saved = undefined
})
afterEach(() => {
  vi.useRealTimers()
  onlineManager.setOnline(true)
})

it('keeps changes on the phone and sends them in order after the app was closed', async () => {
  onlineManager.setOnline(false)
  const sendNothing = vi.fn(async () => undefined)
  const first = openApp(sendNothing)
  first.write('one')
  first.write('two')
  await vi.advanceTimersByTimeAsync(100)
  expect(sendNothing).not.toHaveBeenCalled()
  first.stop()
  first.client.unmount()

  const sent: string[] = []
  openApp(async (text) => sent.push(text))
  await vi.advanceTimersByTimeAsync(100)
  expect(sent).toEqual([])
  onlineManager.setOnline(true)
  await vi.advanceTimersByTimeAsync(100)
  expect(sent).toEqual(['one', 'two'])
  expect(saved).toBeUndefined()
})

it('tries again when the server is away, and gives up when it says no', async () => {
  const send = vi
    .fn<(text: string) => Promise<unknown>>()
    .mockRejectedValueOnce(new Error('unreachable'))
    .mockRejectedValueOnce(new ApiError(503, 'Updating'))
    .mockResolvedValueOnce({})
    .mockRejectedValue(new ApiError(404, 'Not found'))
  const { write } = openApp(send)
  write('one')
  await vi.advanceTimersByTimeAsync(20)
  expect(saved).toContain('one')
  await vi.advanceTimersByTimeAsync(5_000)
  expect(send).toHaveBeenCalledTimes(3)
  expect(saved).toBeUndefined()

  write('two')
  await vi.advanceTimersByTimeAsync(60_000)
  expect(send).toHaveBeenCalledTimes(4)
  expect(saved).toBeUndefined()
})

it('stops trying once someone signed out, after the one try that was already planned', async () => {
  const send = vi.fn(async () => Promise.reject(new ApiError(401, 'Sign in')))
  const { client, stop, write } = openApp(send)
  write('one')
  await vi.advanceTimersByTimeAsync(20)
  stop()
  client.clear()
  await vi.advanceTimersByTimeAsync(60_000)
  expect(send).toHaveBeenCalledTimes(2)
  expect(saved).toContain('one')
})
