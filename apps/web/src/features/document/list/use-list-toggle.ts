import { useEffect, useState } from 'react'

const storageKey = 'docs-list'

export function useListToggle() {
  const [isOpen, setIsOpen] = useState(() => localStorage.getItem(storageKey) !== 'hidden')

  useEffect(() => {
    localStorage.setItem(storageKey, isOpen ? 'shown' : 'hidden')
  }, [isOpen])

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key !== '.' || !(event.metaKey || event.ctrlKey)) return
      event.preventDefault()
      setIsOpen((open) => !open)
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [])

  return { isOpen, toggle: () => setIsOpen((open) => !open) }
}
