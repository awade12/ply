import { createLink } from '@tanstack/react-router'
import type { ComponentProps, ReactNode } from 'react'

type SidebarAnchorProps = ComponentProps<'a'> & { mark: ReactNode; isCurrent?: boolean }

function SidebarAnchor({ mark, isCurrent, children, ...props }: SidebarAnchorProps) {
  return (
    <a
      {...props}
      aria-current={(isCurrent ?? props['aria-current'] === 'page') ? 'page' : undefined}
      className="flex h-8 items-center gap-2.5 rounded-lg px-2.5 text-ink-soft transition-colors hover:bg-selected hover:text-ink aria-[current=page]:bg-chip aria-[current=page]:text-ink"
    >
      <span className="grid size-5 shrink-0 place-items-center text-ink-muted">{mark}</span>
      {children}
    </a>
  )
}

export const SidebarLink = createLink(SidebarAnchor)
