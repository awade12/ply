import { Link } from '@tanstack/react-router'
import { describeMoment } from '../../../shared/date/days.ts'
import { shortenName } from '../../person/describe-person.ts'
import type { Workspace } from '../../team/workspace-queries.ts'
import { listUnder, type Page } from '../data/page-tree.ts'
import { PageMark } from '../look/page-mark.tsx'

type InsidePagesProps = { page: Page; pages: Page[]; workspace: Workspace }

export function InsidePages({ page, pages, workspace }: InsidePagesProps) {
  const editor = workspace.people.find(({ id }) => id === page.editorId)
  const inside = listUnder(pages, page.id)
  return (
    <>
      <p className="mt-2 mb-7 font-normal text-ink-soft">
        {editor ? `${shortenName(editor)} changed this` : 'Changed'},{' '}
        {describeMoment(page.updatedAt)}
      </p>
      {inside.length > 0 && (
        <ul aria-label="Pages inside" className="-mx-2.5 mb-7 flex flex-col">
          {inside.map((each) => {
            const count = listUnder(pages, each.id).length
            return (
              <li key={each.id}>
                <Link
                  to="/$workspace/notes"
                  params={{ workspace: workspace.slug }}
                  search={{ doc: each.id }}
                  className="flex h-10 items-center gap-3 rounded-lg px-2.5 transition-colors hover:bg-ink/6"
                >
                  <PageMark page={each} />
                  <span className="truncate text-[15px]">{each.title || 'Untitled'}</span>
                  {count > 0 && (
                    <span className="shrink-0 font-normal text-ink-muted">
                      {count === 1 ? '1 page inside' : `${count} pages inside`}
                    </span>
                  )}
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
