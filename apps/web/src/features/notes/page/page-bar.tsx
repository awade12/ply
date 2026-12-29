import { Link } from '@tanstack/react-router'
import { Fragment } from 'react'
import { Button } from '../../../shared/ui/button.tsx'
import { Icon } from '../../../shared/ui/icon.tsx'
import { useLayout } from '../../shell/sidebar/arrange/use-layout.ts'
import type { Workspace } from '../../team/workspace-queries.ts'
import { listAbove, type Page } from '../data/page-tree.ts'
import type { Pages } from '../data/use-pages.ts'
import { PageOptions } from './page-options.tsx'

type PageBarProps = {
  page?: Page
  pages: Pages
  workspace: Workspace
  onStatusSlot: (slot: Element | null) => void
  onTitleSlot: (slot: Element | null) => void
}

export function PageBar(props: PageBarProps) {
  const { page, pages, workspace, onStatusSlot, onTitleSlot } = props
  const layout = useLayout(workspace)
  if (!page) return <h1 className="flex-1">Notes</h1>
  const above = listAbove(pages.pages, page)
  const isLong = above.length > 3
  const shown = isLong
    ? above.filter((_, index) => index === 0 || index === above.length - 1)
    : above
  const isFavorite = layout.favorites.includes(page.id)
  const action = isFavorite ? 'Remove from favorites' : 'Add to favorites'
  return (
    <>
      <div className="flex min-w-0 flex-1 items-center gap-1.5">
        {shown.map(({ id, title }, index) => (
          <Fragment key={id}>
            <Link
              to="/$workspace/notes"
              params={{ workspace: workspace.slug }}
              search={{ doc: id }}
              className="max-w-40 truncate font-normal text-ink-soft transition-colors hover:text-ink @max-xl:hidden"
            >
              {title || 'Untitled'}
            </Link>
            <Icon name="next" className="size-3 shrink-0 text-ink-muted @max-xl:hidden" />
            {isLong && index === 0 && (
              <>
                <span
                  title={above
                    .slice(1, -1)
                    .map((each) => each.title || 'Untitled')
                    .join(' › ')}
                  className="font-normal text-ink-muted @max-xl:hidden"
                >
                  …
                </span>
                <Icon name="next" className="size-3 shrink-0 text-ink-muted @max-xl:hidden" />
              </>
            )}
          </Fragment>
        ))}
        {page.isBoard ? (
          <div ref={onTitleSlot} className="flex min-w-0 flex-1 @xl:min-w-32" />
        ) : (
          <h1 className="truncate">{page.title || 'Untitled'}</h1>
        )}
      </div>
      <div ref={onStatusSlot} className="shrink-0 [&_*]:text-ink-soft" />
      <Button
        look="bare"
        size="icon"
        aria-label={action}
        aria-pressed={isFavorite}
        title={action}
        onClick={() => layout.toggleFavorite(page.id)}
        className="text-ink!"
      >
        <Icon name="star" className={isFavorite ? '[&>path]:fill-current' : ''} />
      </Button>
      <PageOptions page={page} pages={pages} workspace={workspace} />
    </>
  )
}
