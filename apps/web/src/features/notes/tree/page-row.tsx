// Deep pages move in less, so their names keep some room.
import { useDraggable } from '@dnd-kit/react'
import type { ReactNode } from 'react'
import { Button } from '../../../shared/ui/button.tsx'
import { Icon } from '../../../shared/ui/icon.tsx'
import { SidebarLink } from '../../shell/sidebar/sidebar-item.tsx'
import type { Page } from '../data/page-tree.ts'
import { PageMark } from '../look/page-mark.tsx'
import type { Drop } from './find-drop.ts'

const findIndent = (depth: number) =>
  10 + Math.min(depth, 3) * 18 + Math.min(Math.max(depth - 3, 0), 6) * 5

type PageRowProps = {
  page: Page
  workspace: string
  depth: number
  isOpen: boolean
  isUnfolded?: boolean
  drop?: Drop
  menu: ReactNode
  onAdd: () => void
  onFold: () => void
  onLeave: () => void
}

export function PageRow(props: PageRowProps) {
  const { page, workspace, depth, isOpen, isUnfolded, drop, menu, onAdd, onFold, onLeave } = props
  const { ref, isDragSource } = useDraggable({ id: page.id })
  const name = page.title || 'Untitled'
  const hasInside = isUnfolded !== undefined
  const isOver = drop?.overId === page.id
  const isInside = drop && drop.parentId === page.id && drop.edge === 'bottom'
  const lineDepth = drop?.parentId === null ? 0 : depth + (isInside ? 1 : 0)
  const tools = hasInside
    ? '[--tools:2rem] hover:[--tools:5rem] focus-within:[--tools:5rem] has-data-popup-open:[--tools:5rem] pointer-coarse:[--tools:5rem]'
    : '[--tools:0.625rem] hover:[--tools:3.75rem] focus-within:[--tools:3.75rem] has-data-popup-open:[--tools:3.75rem] pointer-coarse:[--tools:3.75rem]'

  return (
    <div
      ref={ref}
      data-page={page.id}
      data-glide
      className={`group/page relative rounded-lg transition-[opacity,background-color] ${tools} ${isDragSource ? 'opacity-30' : ''} ${isOver && !drop.edge ? 'bg-ink/16' : ''}`}
    >
      <SidebarLink
        mark={<PageMark page={page} className="text-ink-muted" />}
        to="/$workspace/notes"
        params={{ workspace }}
        search={{ doc: page.id }}
        isCurrent={isOpen}
        draggable={false}
        title={name}
        style={{ paddingLeft: findIndent(depth), paddingRight: 'var(--tools)' }}
        onClick={onLeave}
      >
        <span className="truncate">{name}</span>
      </SidebarLink>
      <span className="absolute inset-y-0 right-1 flex items-center">
        <span className="flex items-center opacity-0 transition-opacity group-hover/page:opacity-100 focus-within:opacity-100 has-data-popup-open:opacity-100 pointer-coarse:opacity-100">
          {menu}
          <Button
            look="bare"
            size="icon"
            aria-label={`New page inside ${name}`}
            title="New page inside"
            className="size-6! hover:bg-ink/10!"
            onClick={onAdd}
          >
            <Icon name="plus" />
          </Button>
        </span>
        {hasInside && (
          <Button
            look="bare"
            size="icon"
            aria-label={`Pages inside ${name}`}
            aria-expanded={isUnfolded}
            className="size-6! text-ink-muted! hover:bg-ink/10!"
            onClick={onFold}
          >
            <Icon
              name="next"
              className={`transition-transform duration-200 motion-reduce:transition-none ${isUnfolded ? 'rotate-90' : ''}`}
            />
          </Button>
        )}
      </span>
      {isOver && drop.edge && (
        <span
          aria-hidden="true"
          style={{ left: findIndent(lineDepth) }}
          className={`pointer-events-none absolute right-2 z-10 h-0.5 rounded-full bg-ink ${drop.edge === 'top' ? '-top-0.5' : '-bottom-0.5'}`}
        />
      )}
    </div>
  )
}
