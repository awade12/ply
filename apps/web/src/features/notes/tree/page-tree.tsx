import { DragDropProvider, DragOverlay } from '@dnd-kit/react'
import { Fold } from '../../../shared/motion/fold.tsx'
import { dragSensors } from '../../shell/sidebar/arrange/drag-sensors.ts'
import type { Layout } from '../../shell/sidebar/arrange/use-layout.ts'
import type { Workspace } from '../../team/workspace-queries.ts'
import { listUnder, type Page } from '../data/page-tree.ts'
import type { Pages } from '../data/use-pages.ts'
import type { Unfolded } from '../data/use-unfolded.ts'
import { PageMark } from '../look/page-mark.tsx'
import type { Drop } from './find-drop.ts'
import { PageMenu } from './page-menu.tsx'
import { PageRow } from './page-row.tsx'
import { usePageDrag } from './use-page-drag.ts'

type TreeTools = {
  pages: Pages
  layout: Layout
  unfolded: Unfolded
  workspace: Workspace
  openId?: string
  onLeave: () => void
}

export function PageTree(props: TreeTools) {
  const { pages, unfolded } = props
  const { list, drop, handlers } = usePageDrag({
    pages: pages.pages,
    unfolded,
    onPlace: pages.place,
  })
  return (
    <DragDropProvider sensors={dragSensors} {...handlers}>
      <div ref={list} data-moving-page={drop ? '' : undefined}>
        <Branch {...props} parentId={null} depth={0} drop={drop} />
      </div>
      <DragOverlay dropAnimation={null}>
        {(source) => {
          const page = pages.pages.find(({ id }) => id === source.id)
          return page && <HeldPage page={page} />
        }}
      </DragOverlay>
    </DragDropProvider>
  )
}

function HeldPage({ page }: { page: Page }) {
  return (
    <span className="ml-28 inline-flex h-9 max-w-52 -rotate-3 cursor-grabbing items-center gap-2.5 rounded-[9px] bg-line-strong pr-4 pl-2.5 shadow-2xl shadow-black/60">
      <PageMark page={page} />
      <span className="truncate">{page.title || 'Untitled'}</span>
    </span>
  )
}

type BranchProps = TreeTools & { parentId: string | null; depth: number; drop?: Drop }

function Branch(props: BranchProps) {
  const { pages, layout, unfolded, workspace, openId, onLeave, parentId, depth, drop } = props
  return (
    <ul className="flex flex-col gap-0.5">
      {listUnder(pages.pages, parentId).map((page) => {
        const hasInside = pages.pages.some((each) => each.parentId === page.id)
        const isUnfolded = unfolded.isUnfolded(page.id)
        return (
          <li key={page.id}>
            <PageRow
              page={page}
              workspace={workspace.slug}
              depth={depth}
              isOpen={page.id === openId}
              isUnfolded={hasInside ? isUnfolded : undefined}
              drop={drop}
              menu={
                <PageMenu page={page} pages={pages} layout={layout} onUnfold={unfolded.unfold} />
              }
              onAdd={() => pages.create(page.id)}
              onFold={() => unfolded.toggle(page.id)}
              onLeave={onLeave}
            />
            {hasInside && (
              <Fold id={`inside-${page.id}`} isOpen={isUnfolded}>
                <div className="pt-0.5">
                  <Branch {...props} parentId={page.id} depth={depth + 1} />
                </div>
              </Fold>
            )}
          </li>
        )
      })}
    </ul>
  )
}
