import { useDraggable } from '@dnd-kit/react'
import type { ReactNode } from 'react'
import { Button } from '../../../shared/ui/button.tsx'
import { Icon } from '../../../shared/ui/icon.tsx'
import { SidebarLink } from '../../shell/sidebar/sidebar-item.tsx'
import type { Page } from '../data/page-tree.ts'
import { PageMark } from '../look/page-mark.tsx'
import type { Drop } from './find-drop.ts'

const step = 18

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
    ? 'group-hover/page:[&>a]:pr-20 group-focus-within/page:[&>a]:pr-20 pointer-coarse:[&>a]:pr-20 [&>a]:pr-8'
    : 'hover:[&>a]:pr-15 focus-within:[&>a]:pr-15 pointer-coarse:[&>a]:pr-15'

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
        style={{ paddingLeft: 10 + depth * step }}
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
          style={{ left: 10 + lineDepth * step }}
          className={`pointer-events-none absolute right-2 z-10 h-0.5 rounded-full bg-ink ${drop.edge === 'top' ? '-top-0.5' : '-bottom-0.5'}`}
        />
      )}
    </div>
  )
}
