// Enter and Space keep their usual job while a button or link has the focus.
import { useEffect } from 'react'
import { isFreeKey } from '../../../shared/keyboard/is-free-key.ts'

export function useSortKeys(onKey: (key: string) => boolean) {
  useEffect(() => {
    function handleKey(event: Event) {
      if (!isFreeKey(event)) return
      const isPress = event.key === 'Enter' || event.key === ' '
      if (isPress && event.target instanceof Element && event.target.closest('a, button')) return
      if (onKey(event.key.toLowerCase())) event.preventDefault()
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [onKey])
}
