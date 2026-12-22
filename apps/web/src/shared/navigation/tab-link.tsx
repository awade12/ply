import { createLink } from '@tanstack/react-router'
import type { ComponentProps } from 'react'

export const TabLink = createLink((props: ComponentProps<'a'>) => (
  <a
    {...props}
    className="flex h-8 items-center text-ink-muted transition-colors hover:text-ink aria-[current=page]:text-ink"
  />
))
