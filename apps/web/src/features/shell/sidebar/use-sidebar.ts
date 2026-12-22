// Wide screens show the sidebar beside the page until it's closed, and that choice is remembered.
// Phones have no room beside the page, so there it opens over the page.
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'

const storageKey = 'sidebar'
const wideScreen = window.matchMedia('(width >= 48rem)')

function watchWidth(onChange: () => void) {
  wideScreen.addEventListener('change', onChange)
  return () => wideScreen.removeEventListener('change', onChange)
}

export function useSidebar() {
  const isWide = useSyncExternalStore(watchWidth, () => wideScreen.matches)
  const [isKept, setIsKept] = useState(() => localStorage.getItem(storageKey) !== 'hidden')
  const [isFloating, setIsFloating] = useState(false)

  const toggle = useCallback(() => {
    if (!isWide) {
      setIsFloating((open) => !open)
      return
    }
    setIsKept(!isKept)
    localStorage.setItem(storageKey, isKept ? 'hidden' : 'shown')
  }, [isWide, isKept])

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setIsFloating(false)
      if (event.key.toLowerCase() === 'b' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault()
        toggle()
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [toggle])

  return {
    isDocked: isWide && isKept,
    isFloating: isFloating && !isWide,
    toggle,
    close: () => setIsFloating(false),
  }
}
