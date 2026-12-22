import type { ReactNode } from 'react'
import { Avatar } from '../../../shared/ui/avatar.tsx'
import { Icon, type IconName } from '../../../shared/ui/icon.tsx'
import { palettes, shapes } from '../../team/avatar/avatar-art.ts'
import { WorkspaceLogo } from '../../team/avatar/workspace-logo.tsx'
import { mapProject, people, rideProject } from './sample.ts'

type Page = 'Your move' | 'Issues'

type RowProps = { icon: IconName; name: string; isOpen?: boolean; count?: number }

function Row({ icon, name, isOpen = false, count }: RowProps) {
  return (
    <div
      className={`flex h-8 items-center gap-2.5 rounded-lg px-2.5 font-normal ${isOpen ? 'bg-selected text-ink' : 'text-ink-soft'}`}
    >
      <span className="grid w-5 place-items-center text-ink-muted">
        <Icon name={icon} />
      </span>
      {name}
      {count && <span className="ml-auto text-accent">{count}</span>}
    </div>
  )
}

function Sidebar({ page }: { page: Page }) {
  return (
    <div className="hidden w-62 shrink-0 flex-col px-3 py-3.5 @4xl:flex">
      <div className="flex h-9 items-center gap-2.5 px-2.5 text-sm font-semibold">
        <WorkspaceLogo workspace={{ name: 'Harbour Bikes', logoId: null }} />
        Harbour Bikes
      </div>
      <div className="mt-5 flex flex-col gap-0.5">
        <Row icon="arrow" name="Your move" count={3} isOpen={page === 'Your move'} />
        <Row icon="project" name="All projects" />
      </div>
      <div className="mt-5 flex flex-col gap-0.5">
        <div className="flex h-9 items-center gap-2.5 px-2.5 text-sm font-semibold">
          <svg viewBox="0 0 40 40" aria-hidden="true" className="size-5 rounded-full">
            <path d="M0 0H40V40H0Z" className={palettes[0][0]} />
            <path d={shapes[0][0]} className={palettes[0][1]} />
            <path d={shapes[0][1]} className={palettes[0][2]} />
          </svg>
          App
          <Icon name="switch" className="ml-auto text-ink-muted" />
        </div>
        <Row icon="issues" name="Issues" isOpen={page === 'Issues'} />
        <Row icon="cycle" name="Cycle" />
        <Row icon="sort" name="Sort" />
        <Row icon="recap" name="Recap" />
      </div>
      <p className="mt-5.5 mb-1.5 px-2.5 font-normal text-ink-muted">Projects in App</p>
      {[rideProject, mapProject].map(({ name, color }) => (
        <div key={name} className="flex h-8 items-center gap-2.5 px-2.5 font-normal text-ink-soft">
          <span className="grid w-5 place-items-center">
            <span className={`size-2.5 rounded-[3px] ${color}`} />
          </span>
          {name}
        </div>
      ))}
      <div className="mt-auto">
        <Row icon="settings" name="Settings" />
        <div className="flex h-8 items-center gap-2.5 px-2.5 font-normal text-ink-soft">
          <Avatar person={people.sana} />
          Sana Malik
        </div>
      </div>
    </div>
  )
}

function TopBar({ page, otherView }: { page: Page; otherView?: IconName }) {
  return (
    <div className="flex h-12 shrink-0 items-center gap-3.5 pr-3 pl-5">
      <Icon name="sidebar" className="text-ink-soft" />
      {otherView && (
        <span className="text-ink-soft">
          App <span className="text-ink-muted">›</span>
        </span>
      )}
      <span className="-ml-1.5 first-of-type:ml-0">{page}</span>
      {otherView && (
        <>
          <span className="ml-3 hidden gap-4 text-ink-muted @xl:flex">
            All <span className="text-ink">Active</span> Backlog
          </span>
          <span className="ml-auto flex items-center gap-4 text-ink-soft">
            <Icon name="filter" />
            <Icon name={otherView} />
            <span className="grid size-7 place-items-center rounded-[7px] bg-accent text-accent-ink">
              <Icon name="plus" />
            </span>
          </span>
        </>
      )}
    </div>
  )
}

type AppWindowProps = {
  page: Page
  otherView?: IconName
  hasSidebar?: boolean
  children: ReactNode
}

export function AppWindow({ page, otherView, hasSidebar = true, children }: AppWindowProps) {
  return (
    <div className="@container relative w-full">
      <div className="flex rounded-[18px] bg-canvas p-1.5 outline outline-line sm:p-2 @4xl:h-165">
        {hasSidebar && <Sidebar page={page} />}
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-[10px] border border-line bg-panel">
          <TopBar page={page} otherView={otherView} />
          {children}
        </div>
      </div>
    </div>
  )
}
