// Listens while the app is open. Every new connection reloads whatever it may have missed.
// The old connection is always closed first, because a phone only keeps a few open to one server.
// Nothing reloads while changes wait to be sent, because the server doesn't know about them yet.
import { onlineManager, useQueryClient } from '@tanstack/react-query'
import type { LiveEvent } from '@tracker/contract'
import { fetch } from 'expo/fetch'
import { useEffect } from 'react'
import { AppState } from 'react-native'
import { listWaiting } from '../offline/send-later.ts'
import { readEvents } from './read-events.ts'

const pause = 3_000
const patience = 10_000
const quietKinds: LiveEvent['kind'][] = ['agent-seen', 'board-turn']

type Listening = {
  url: string
  headers: Record<string, string>
  signal: AbortSignal
  onOpen: () => void
  onSignedOut: () => void
  onEvent: (kind: string) => void
}

async function listen({ url, headers, signal, onOpen, onSignedOut, onEvent }: Listening) {
  const response = await fetch(url, { headers, signal, credentials: 'omit' })
  if (response.status === 401) return onSignedOut()
  if (!response.ok || !response.body) return
  onOpen()
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let unread = ''
  while (true) {
    const { done, value } = await reader.read()
    if (done) return
    const { kinds, rest } = readEvents(unread + decoder.decode(value, { stream: true }))
    unread = rest
    kinds.forEach(onEvent)
  }
}

type LiveUpdates = { address: string; token: string; organizationId: string }

export function useLiveUpdates({ address, token, organizationId }: LiveUpdates) {
  const queryClient = useQueryClient()

  useEffect(() => {
    let connection: AbortController | undefined
    let retry: ReturnType<typeof setTimeout> | undefined
    let isBehind = false

    function reload() {
      isBehind = listWaiting(queryClient).length > 0
      if (!isBehind) void queryClient.invalidateQueries()
    }

    const unsubscribe = queryClient.getMutationCache().subscribe(() => {
      if (isBehind) reload()
    })

    async function connect() {
      const own = new AbortController()
      connection = own
      let isOpen = false
      const timer = setTimeout(() => own.abort(), patience)
      await listen({
        url: `${address}/api/live/${organizationId}`,
        headers: { authorization: `Bearer ${token}` },
        signal: own.signal,
        onOpen: () => {
          isOpen = true
          clearTimeout(timer)
          onlineManager.setOnline(true)
          reload()
        },
        onSignedOut: () => void queryClient.invalidateQueries({ queryKey: ['user'] }),
        onEvent: (kind) => {
          if (!quietKinds.some((quiet) => quiet === kind)) reload()
        },
      }).catch(() => undefined)
      clearTimeout(timer)
      own.abort()
      if (connection !== own) return
      if (!isOpen) onlineManager.setOnline(false)
      retry = setTimeout(connect, pause)
    }

    function disconnect() {
      clearTimeout(retry)
      connection?.abort()
      connection = undefined
    }

    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'background') disconnect()
      if (state === 'active' && !connection) void connect()
    })
    void connect()
    return () => {
      appState.remove()
      unsubscribe()
      disconnect()
    }
  }, [address, token, organizationId, queryClient])
}
