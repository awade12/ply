// The sign-in goes along with every request, and only ever to the person's own Ply.
// Whether Ply answers is what counts as having a connection, because Wi-Fi alone doesn't say that.
import { onlineManager } from '@tanstack/react-query'
import { createClient } from '@tracker/client'
import type { Session } from '../../../features/account/session.tsx'

const unreachable = "Ply couldn't be reached. Check your connection and try again."
const patience = 15_000
const awayStatuses = [502, 503, 504]

async function sendWithin(send: typeof fetch, input: RequestInfo | URL, init: RequestInit) {
  const isReading = (init.method ?? 'GET').toUpperCase() === 'GET'
  if (!isReading || init.signal) return send(input, init)
  const own = new AbortController()
  const timer = setTimeout(() => own.abort(), patience)
  return send(input, { ...init, signal: own.signal }).finally(() => clearTimeout(timer))
}

export const createApi = ({ address, token }: Session, send: typeof fetch = fetch) =>
  createClient(address, {
    fetch: async (input: RequestInfo | URL, init?: RequestInit) => {
      const headers = new Headers(init?.headers)
      headers.set('authorization', `Bearer ${token}`)
      try {
        const response = await sendWithin(send, input, { ...init, headers, credentials: 'omit' })
        onlineManager.setOnline(!awayStatuses.includes(response.status))
        return response
      } catch (error) {
        if (init?.signal?.aborted) throw error
        onlineManager.setOnline(false)
        throw new Error(unreachable)
      }
    },
  })
