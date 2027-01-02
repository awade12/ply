// One lock for every board, kept in this browser, so a phone can stay locked while a computer isn't.
import { useState } from 'react'

const storageKey = 'board-lock'

export function useBoardLock(isNew: boolean) {
  const [isLocked, setIsLocked] = useState(
    () => !isNew && localStorage.getItem(storageKey) === 'locked',
  )
  return {
    isLocked,
    change(shouldLock: boolean) {
      setIsLocked(shouldLock)
      localStorage.setItem(storageKey, shouldLock ? 'locked' : 'open')
    },
  }
}
