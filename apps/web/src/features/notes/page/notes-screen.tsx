import { useSuspenseQuery } from '@tanstack/react-query'
import { useScroll } from 'motion/react'
import { Suspense, useRef, useState } from 'react'
import { BoardScreen } from '../../board/board-screen.tsx'
import { DeletedDocs } from '../../document/deleted/deleted-docs.tsx'
import { deletedDocumentsQuery, documentsQuery } from '../../document/documents-query.ts'
import { DocumentEditor } from '../../document/editor/document-editor.tsx'
import { EmptyDocs } from '../../document/empty-docs.tsx'
import { HistoryScreen } from '../../document/history/history-screen.tsx'
import type { IssueContext } from '../../issue/data/issue-context.ts'
import { AppShell } from '../../shell/app-shell.tsx'
import { findOpen } from '../data/page-tree.ts'
import { usePages } from '../data/use-pages.ts'
import { PageCover } from '../look/page-cover.tsx'
import { InsidePages } from './inside-pages.tsx'
import { PageBar } from './page-bar.tsx'
import { PageHeading } from './page-heading.tsx'

type NotesScreenProps = { context: IssueContext; documentId?: string; view?: 'history' | 'deleted' }

export function NotesScreen({ context, documentId, view }: NotesScreenProps) {
  const { workspace } = context
  const place = { organizationId: workspace.id, projectId: null }
  const { data: documents } = useSuspenseQuery(documentsQuery(place))
  const { data: deleted } = useSuspenseQuery(deletedDocumentsQuery(place))
  const pages = usePages(workspace)
  const [statusSlot, setStatusSlot] = useState<Element | null>(null)
  const [titleSlot, setTitleSlot] = useState<Element | null>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const { scrollY } = useScroll({ container: scroller })
  const page = view === 'deleted' ? undefined : findOpen(documents, documentId)

  return (
    <AppShell
      isSeamless
      workspace={workspace}
      cover={<PageCover page={view || page?.isBoard ? undefined : page} scrolled={scrollY} />}
      header={
        <PageBar
          page={page}
          pages={pages}
          workspace={workspace}
          onStatusSlot={setStatusSlot}
          onTitleSlot={setTitleSlot}
        />
      }
    >
      <div ref={scroller} className="relative h-full scroll-fade overflow-y-auto">
        {view === 'deleted' && <DeletedDocs documents={deleted} context={context} word="note" />}
        {!page && view !== 'deleted' && <EmptyDocs place="workspace" />}
        {page && view === 'history' && (
          <HistoryScreen key={page.id} documentId={page.id} projectId={null} context={context} />
        )}
        {page?.isBoard && !view && (
          <BoardScreen
            key={page.id}
            documentId={page.id}
            context={context}
            slots={{ status: statusSlot, title: titleSlot }}
          />
        )}
        {page && !page.isBoard && !view && (
          <Suspense>
            <DocumentEditor
              key={page.id}
              documentId={page.id}
              projectId={null}
              context={context}
              page={{
                statusSlot,
                above: <PageHeading page={page} onChange={pages.change} />,
                below: <InsidePages page={page} pages={documents} workspace={workspace} />,
              }}
            />
          </Suspense>
        )}
      </div>
    </AppShell>
  )
}
