import type { Layout } from '../../shell/sidebar/arrange/use-layout.ts'
import { SidebarLink } from '../../shell/sidebar/sidebar-item.tsx'
import type { Workspace } from '../../team/workspace-queries.ts'
import type { Page } from '../data/page-tree.ts'
import { PageMark } from '../look/page-mark.tsx'

type FavoritePagesProps = {
  pages: Page[]
  layout: Layout
  workspace: Workspace
  onLeave: () => void
}

export function FavoritePages({ pages, layout, workspace, onLeave }: FavoritePagesProps) {
  const favorites = layout.favorites.flatMap((id) => pages.find((page) => page.id === id) ?? [])
  if (favorites.length === 0) return null
  return (
    <section className="mb-5">
      <h2 className="px-2.5 pb-1.5 font-normal text-ink-soft">Favorites</h2>
      <ul className="flex flex-col gap-0.5">
        {favorites.map((page) => (
          <li key={page.id}>
            <SidebarLink
              mark={<PageMark page={page} className="text-ink-muted" />}
              to="/$workspace/notes"
              params={{ workspace: workspace.slug }}
              search={{ doc: page.id }}
              isCurrent={false}
              title={page.title || 'Untitled'}
              onClick={onLeave}
            >
              <span className="truncate text-ink">{page.title || 'Untitled'}</span>
            </SidebarLink>
          </li>
        ))}
      </ul>
    </section>
  )
}
