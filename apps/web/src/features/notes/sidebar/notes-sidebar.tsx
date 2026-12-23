import { useMatch } from '@tanstack/react-router'
import { useState } from 'react'
import { Button } from '../../../shared/ui/button.tsx'
import { Icon } from '../../../shared/ui/icon.tsx'
import { useLayout } from '../../shell/sidebar/arrange/use-layout.ts'
import { SidebarLink } from '../../shell/sidebar/sidebar-item.tsx'
import type { Workspace } from '../../team/workspace-queries.ts'
import { findOpen, listAbove } from '../data/page-tree.ts'
import { usePages } from '../data/use-pages.ts'
import { useUnfolded } from '../data/use-unfolded.ts'
import { useEscape, useWayBack } from '../data/way-back.ts'
import { PageTree } from '../tree/page-tree.tsx'
import { FavoritePages } from './favorite-pages.tsx'
import { FoundNotes } from './found-notes.tsx'

type NotesSidebarProps = { workspace: Workspace; onLeave: () => void }

export function NotesSidebar({ workspace, onLeave }: NotesSidebarProps) {
  const [words, setWords] = useState('')
  const pages = usePages(workspace)
  const layout = useLayout(workspace)
  const search = useMatch({ from: '/_signed-in/$workspace/notes/', shouldThrow: false })?.search
  const isShowingDeleted = search?.view === 'deleted'
  const open = isShowingDeleted ? undefined : findOpen(pages.pages, search?.doc)
  const around = listAbove(pages.pages, open).map(({ id }) => id)
  const unfolded = useUnfolded(workspace.id, around)
  const leave = useWayBack(workspace.slug)
  useEscape(leave)
  const tree = { pages, layout, unfolded, workspace, openId: open?.id, onLeave }

  return (
    <>
      <div className="flex h-9 shrink-0 items-center justify-between">
        <button
          type="button"
          aria-label="Leave Notes"
          title="Back to where you were (Esc)"
          onClick={leave}
          className="flex h-9 items-center gap-1.5 rounded-lg pr-3 pl-1.5 text-sm font-semibold transition-colors hover:bg-ink/8"
        >
          <Icon name="back" />
          Notes
        </button>
        <Button
          look="bare"
          size="icon"
          aria-label="New note"
          title="New note"
          disabled={pages.isCreating}
          onClick={() => pages.create(null)}
          className="mr-1 text-ink! hover:bg-ink/10!"
        >
          <Icon name="plus" />
        </Button>
      </div>
      <label className="mt-1 flex h-8 shrink-0 items-center gap-2.5 rounded-lg px-2.5 transition-colors focus-within:bg-ink/10 hover:bg-ink/8">
        <span className="grid size-5 place-items-center text-ink-soft">
          <Icon name="search" />
        </span>
        <input
          type="text"
          aria-label="Search notes"
          placeholder="Search notes"
          value={words}
          onChange={(event) => setWords(event.target.value)}
          onKeyDown={(event) => event.key === 'Escape' && setWords('')}
          className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-ink"
        />
      </label>
      {pages.error && (
        <p role="alert" className="px-2.5 pt-3 text-danger">
          {pages.error.message}
        </p>
      )}
      <div className="scroll-fade mt-4 min-h-0 flex-1 overflow-y-auto pb-6">
        {words.trim() ? (
          <FoundNotes words={words.trim()} workspace={workspace} onLeave={onLeave} />
        ) : (
          <>
            <FavoritePages pages={pages.pages} layout={layout} {...{ workspace, onLeave }} />
            <h2 className="px-2.5 pb-1.5 font-normal text-ink-soft">Pages</h2>
            <PageTree {...tree} />
          </>
        )}
      </div>
      <div className="shrink-0 pt-2">
        <SidebarLink
          mark={<Icon name="trash" />}
          to="/$workspace/notes"
          params={{ workspace: workspace.slug }}
          search={{ view: 'deleted' }}
          isCurrent={isShowingDeleted}
          onClick={onLeave}
        >
          Deleted
        </SidebarLink>
      </div>
    </>
  )
}
