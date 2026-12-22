import { useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { Icon } from '../../../shared/ui/icon.tsx'
import { MatchedText } from '../../quick-menu/list/match-text.tsx'
import { MenuList } from '../../quick-menu/list/menu-list.tsx'
import { MenuWindow } from '../../quick-menu/list/menu-window.tsx'
import { findInGuide, type GuidePlace } from './find-in-guide.ts'

function SearchList({ onClose }: { onClose: () => void }) {
  const [text, setText] = useState('')
  const navigate = useNavigate()
  const words = text.trim()

  const makeRow = ({ page, section, title, from, words: line }: GuidePlace) => ({
    id: `${page}-${section ?? 'page'}`,
    mark: <Icon name={section ? 'heading' : 'document'} className="text-ink-muted" />,
    title: words ? <MatchedText text={title} words={words} /> : title,
    line: line.length > 60 ? `${line.slice(0, 60).trim()}…` : line,
    end: from,
    act: () => {
      onClose()
      navigate({ to: '/docs/$page', params: { page }, hash: section })
    },
  })

  const rows = findInGuide(words).map(makeRow)
  return (
    <MenuList
      menu={{ close: onClose }}
      label="Search the docs"
      placeholder="Search the docs"
      words={text}
      onWords={setText}
      groups={[{ rows }]}
      message={rows.length === 0 ? 'Nothing matches that.' : undefined}
      hints={['Enter to open', 'Esc to close']}
    />
  )
}

export function GuideSearch() {
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      const isShortcut = event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)
      if (!isShortcut || event.shiftKey || event.altKey) return
      event.preventDefault()
      setIsOpen((wasOpen) => !wasOpen)
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [])

  return (
    <>
      <button
        type="button"
        aria-label="Search the docs"
        onClick={() => setIsOpen(true)}
        className="flex h-10 items-center gap-2 text-[15px] font-normal text-ink-soft transition-colors hover:text-ink"
      >
        <Icon name="search" />
        <span className="max-sm:hidden">
          Search <span className="text-ink-muted">⌘K</span>
        </span>
      </button>
      <MenuWindow
        label="Search the docs"
        isOpen={isOpen}
        shouldReturnFocus={() => true}
        onClose={() => setIsOpen(false)}
      >
        <SearchList onClose={() => setIsOpen(false)} />
      </MenuWindow>
    </>
  )
}
