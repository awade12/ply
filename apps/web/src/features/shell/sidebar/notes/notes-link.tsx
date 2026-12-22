import { Link } from '@tanstack/react-router'
import { useState } from 'react'
import { Icon } from '../../../../shared/ui/icon.tsx'
import { GlowingPages } from './glowing-pages.tsx'

type NotesLinkProps = { workspace: string; onLeave: () => void }

export function NotesLink({ workspace, onLeave }: NotesLinkProps) {
  const [isPointed, setIsPointed] = useState(false)
  return (
    <Link
      to="/$workspace/notes"
      params={{ workspace }}
      activeOptions={{ includeSearch: false }}
      onClick={onLeave}
      onPointerEnter={({ pointerType }) => setIsPointed(pointerType === 'mouse')}
      onPointerLeave={() => setIsPointed(false)}
      onFocus={({ currentTarget }) => setIsPointed(currentTarget.matches(':focus-visible'))}
      onBlur={() => setIsPointed(false)}
      className="relative flex h-11 items-center gap-2.5 rounded-lg px-2.5 transition-colors"
    >
      {({ isActive }) => (
        <>
          <span className="grid size-5 shrink-0 place-items-center">
            <Icon name="document" />
          </span>
          Notes
          <GlowingPages pose={isActive ? 'open' : isPointed ? 'pointed' : 'resting'} />
        </>
      )}
    </Link>
  )
}
