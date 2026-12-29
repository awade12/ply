import { Link } from '@tanstack/react-router'
import { useSearch } from '../../quick-menu/data/search-query.ts'
import { MatchedText } from '../../quick-menu/list/match-text.tsx'
import type { Workspace } from '../../team/workspace-queries.ts'
import { PageMark } from '../look/page-mark.tsx'

type FoundNotesProps = { words: string; workspace: Workspace; onLeave: () => void }

export function FoundNotes({ words, workspace, onLeave }: FoundNotesProps) {
  const { found, error, isBusy } = useSearch(workspace.id, words, 'notes')
  if (error) {
    return (
      <p role="alert" className="px-2.5 text-danger">
        {error.message}
      </p>
    )
  }
  return (
    <>
      <ul aria-label="Notes found" className="flex flex-col gap-0.5">
        {found?.documents.map((page) => (
          <li key={page.id}>
            <Link
              to="/$workspace/notes"
              params={{ workspace: workspace.slug }}
              search={{ doc: page.id }}
              onClick={onLeave}
              data-glide
              title={page.title || 'Untitled'}
              className="flex gap-2.5 rounded-lg px-2.5 py-1.5"
            >
              <span className="grid size-5 shrink-0 place-items-center text-ink-muted">
                <PageMark page={page} />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-ink">
                  <MatchedText text={page.title || 'Untitled'} words={words} />
                </span>
                {page.line && (
                  <span className="block truncate text-xs leading-5 font-normal text-ink-muted">
                    <MatchedText text={page.line} words={words} />
                  </span>
                )}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {found?.documents.length === 0 && !isBusy && (
        <p className="px-2.5 font-normal text-ink-muted">No notes match.</p>
      )}
    </>
  )
}
