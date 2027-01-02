// The sign-in is kept in the iPhone's keychain, where other apps can't read it. It can be read while the phone
// is locked, because the widget counts again then, and it never leaves this phone in a backup.
import * as SecureStore from 'expo-secure-store'
import { createContext, type ReactNode, use, useCallback, useMemo, useState } from 'react'
import { z } from 'zod'

const storageKey = 'session'
const savedSession = z.object({ address: z.url(), token: z.string().min(1) })

export type Session = z.infer<typeof savedSession>

export function readSession() {
  try {
    return savedSession.parse(JSON.parse(SecureStore.getItem(storageKey) ?? ''))
  } catch {
    return undefined
  }
}

type SessionKeeper = {
  session?: Session
  startSession: (session: Session) => void
  endSession: () => void
}

const SessionContext = createContext<SessionKeeper | undefined>(undefined)

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState(readSession)
  const startSession = useCallback((next: Session) => {
    SecureStore.setItem(storageKey, JSON.stringify(next), {
      keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
    })
    setSession(next)
  }, [])
  const endSession = useCallback(() => {
    void SecureStore.deleteItemAsync(storageKey)
    setSession(undefined)
  }, [])
  const keeper = useMemo(
    () => ({ session, startSession, endSession }),
    [session, startSession, endSession],
  )
  return <SessionContext value={keeper}>{children}</SessionContext>
}

export function useSession() {
  const keeper = use(SessionContext)
  if (!keeper) throw new Error('SessionProvider is missing')
  return keeper
}
