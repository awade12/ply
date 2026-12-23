// Leaving Notes returns to the page that was open before it, also after a refresh.
import { useRouter } from '@tanstack/react-router'
import { useCallback, useEffect } from 'react'
import { isFreeKey } from '../../../shared/keyboard/is-free-key.ts'

const readKey = (workspace: string) => `before-notes:${workspace}`

export const keepWayBack = (workspace: string, address: string) =>
  sessionStorage.setItem(readKey(workspace), address)

export function useWayBack(workspace: string) {
  const { history } = useRouter()
  return useCallback(
    () => history.push(sessionStorage.getItem(readKey(workspace)) ?? `/${workspace}/your-move`),
    [history, workspace],
  )
}

export function useEscape(leave: () => void) {
  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      const isMoving = document.querySelector('[data-moving-page]') !== null
      if (event.key === 'Escape' && isFreeKey(event) && !isMoving) leave()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [leave])
}
