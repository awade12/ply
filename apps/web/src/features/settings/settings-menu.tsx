// Wide pages show the menu down the left side. Narrow ones show it as a row of tabs.
import { createLink, useLocation } from '@tanstack/react-router'
import { type ComponentProps, useEffect, useRef } from 'react'
import { TabLink } from '../../shared/navigation/tab-link.tsx'

const pages = [
  { to: '/$workspace/settings', label: 'Profile', isExact: true },
  { to: '/$workspace/settings/workspace', label: 'Workspace' },
  { to: '/$workspace/settings/members', label: 'Members' },
  { to: '/$workspace/settings/ply-agent', label: 'Ply agent' },
  { to: '/$workspace/settings/connections', label: 'Connections' },
  { to: '/$workspace/settings/teams', label: 'Teams' },
  { to: '/$workspace/settings/labels', label: 'Labels' },
  { to: '/$workspace/settings/templates', label: 'Templates' },
  { to: '/$workspace/settings/deleted', label: 'Deleted' },
] as const

const SideLink = createLink((props: ComponentProps<'a'>) => (
  <a
    {...props}
    className="flex h-8 items-center rounded-lg px-2.5 text-ink-soft transition-colors hover:bg-selected hover:text-ink aria-[current=page]:bg-selected aria-[current=page]:text-ink"
  />
))

export function SettingsSideMenu({ workspace }: { workspace: string }) {
  return (
    <nav
      aria-label="Settings"
      className="hidden w-46 shrink-0 flex-col gap-0.5 pt-4 pl-3 @4xl:flex"
    >
      {pages.map(({ to, label, ...page }) => (
        <SideLink
          key={to}
          to={to}
          params={{ workspace }}
          activeOptions={{ exact: 'isExact' in page }}
        >
          {label}
        </SideLink>
      ))}
    </nav>
  )
}

export function SettingsTabs({ workspace }: { workspace: string }) {
  const tabs = useRef<HTMLElement>(null)
  const path = useLocation({ select: ({ pathname }) => pathname })

  useEffect(() => {
    const links = [...(tabs.current?.querySelectorAll('a') ?? [])]
    const current = links.findLast((link) => path.startsWith(link.pathname))
    current?.scrollIntoView({ inline: 'center', block: 'nearest' })
  }, [path])

  return (
    <nav
      ref={tabs}
      aria-label="Settings"
      className="flex gap-5 overflow-x-auto whitespace-nowrap @4xl:hidden @max-3xl:-mr-12 @max-3xl:mb-1 @max-3xl:-ml-7 @max-3xl:basis-[calc(100%+4.75rem)] @max-3xl:gap-3.5 @max-3xl:mask-r-from-85% @max-3xl:pr-10"
    >
      {pages.map(({ to, label, ...page }) => (
        <TabLink
          key={to}
          to={to}
          params={{ workspace }}
          activeOptions={{ exact: 'isExact' in page }}
        >
          {label}
        </TabLink>
      ))}
    </nav>
  )
}
