import { Link } from '@tanstack/react-router'
import { motion } from 'motion/react'
import { describeMoment } from '../../../shared/date/days.ts'
import { Icon } from '../../../shared/ui/icon.tsx'
import { shortenName } from '../../person/describe-person.ts'
import type { Person } from '../../team/workspace-queries.ts'
import type { DocumentSummary } from '../documents-query.ts'

export const documentIcons = { note: 'document', decision: 'decision' } as const

export function describeEditor(document: DocumentSummary, people: Person[]) {
  const editor = people.find(({ id }) => id === document.editorId)
  const time = describeMoment(document.updatedAt)
  return editor ? `${shortenName(editor)}, ${time}` : time
}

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
                  from="/$workspace/projects/$project/docs"
                  to="/$workspace/projects/$project/docs"
                  search={{ doc: document.id }}
                  aria-current={document.id === selectedId ? 'page' : undefined}
                  className={`flex gap-2.5 rounded-[8px] p-2.5 hover:bg-selected ${document.id === selectedId ? 'bg-chip' : ''}`}
                >
                  <Icon name={documentIcons[document.kind]} className="mt-px text-ink-soft" />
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
          from="/$workspace/projects/$project/docs"
          to="/$workspace/projects/$project/docs"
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
