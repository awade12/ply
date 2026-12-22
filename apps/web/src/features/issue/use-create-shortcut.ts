// Pages listen on the document, so they answer before the quick menu, which listens on the window.
import { useEffect } from 'react'
import { isFreeKey } from '../../shared/keyboard/is-free-key.ts'

export function useCreateShortcut(onCreate: () => void, place: Document | Window = document) {
  useEffect(() => {
    function handleKey(event: Event) {
      if (!isFreeKey(event) || event.key.toLowerCase() !== 'c') return
      event.preventDefault()
      onCreate()
    }
    place.addEventListener('keydown', handleKey)
    return () => place.removeEventListener('keydown', handleKey)
  }, [onCreate, place])
}
