import { Link } from '@tanstack/react-router'
import { type DocumentSummary, describeEditor, type Person } from '@tracker/client'
import { motion } from 'motion/react'
import { Icon } from '../../../shared/ui/icon.tsx'
import { PageMark } from '../../notes/look/page-mark.tsx'

type DocumentListProps = {
  documents: DocumentSummary[]
  deletedCount: number
  selectedId?: string
  isShowingDeleted: boolean
  people: Person[]
}

export function DocumentList(props: DocumentListProps) {
  const { documents, deletedCount, selectedId, isShowingDeleted, people } = props
  const loose = documents.filter(({ isPinned }) => !isPinned)
  const groups = [
    { title: 'Pinned', documents: documents.filter(({ isPinned }) => isPinned) },
    { title: 'Notes', documents: loose.filter(({ kind }) => kind === 'note') },
    { title: 'Decisions', documents: loose.filter(({ kind }) => kind === 'decision') },
  ].filter((group) => group.documents.length > 0)

  return (
    <>
      {groups.map((group) => (
        <section key={group.title} className="mb-6">
          <h2 className="px-2.5 pb-1.5 text-xs leading-[18px] text-ink-muted">{group.title}</h2>
          <ul className="flex flex-col gap-1">
            {group.documents.map((document) => (
              <motion.li key={document.id} layout="position">
                <Link
                  to="."
                  search={{ doc: document.id }}
                  aria-current={document.id === selectedId ? 'page' : undefined}
                  className={`flex gap-2.5 rounded-[8px] p-2.5 hover:bg-selected ${document.id === selectedId ? 'bg-chip' : ''}`}
                >
                  <PageMark page={document} className="mt-px text-ink-soft" />
                  <span className="min-w-0">
                    <span className="block truncate">{document.title || 'Untitled'}</span>
                    <span className="block truncate text-xs leading-5 font-normal text-ink-muted">
                      {describeEditor(document, people)}
                    </span>
                  </span>
                </Link>
              </motion.li>
            ))}
          </ul>
        </section>
      ))}
      {(deletedCount > 0 || isShowingDeleted) && (
        <Link
          to="."
          search={{ view: 'deleted' }}
          aria-current={isShowingDeleted ? 'page' : undefined}
          className={`flex h-9 items-center gap-2.5 rounded-[8px] px-2.5 hover:bg-selected ${isShowingDeleted ? 'bg-chip' : 'text-ink-soft'}`}
        >
          <Icon name="trash" />
          <span className="flex-1">Deleted</span>
          <span className="text-xs font-normal text-ink-muted">{deletedCount}</span>
        </Link>
      )}
    </>
  )
}
