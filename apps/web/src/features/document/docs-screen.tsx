import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { Suspense, useCallback, useState } from 'react'
import { Button } from '../../shared/ui/button.tsx'
import { Icon } from '../../shared/ui/icon.tsx'
import type { IssueContext } from '../issue/data/issue-context.ts'
import { ProjectShell } from '../project/page/project-shell.tsx'
import type { Project } from '../project/projects-query.ts'
import { DeletedDocs } from './deleted/deleted-docs.tsx'
import { UndoDocument } from './deleted/undo-document.tsx'
import {
  createDocument,
  type DocumentSummary,
  deletedDocumentsQuery,
  documentsQuery,
} from './documents-query.ts'
import { DocumentEditor } from './editor/document-editor.tsx'
import { HistoryScreen } from './history/history-screen.tsx'
import { DocumentActions } from './list/document-actions.tsx'
import { DocumentList } from './list/document-list.tsx'
import { ListPanel } from './list/list-panel.tsx'
import { useListToggle } from './list/use-list-toggle.ts'

type DocsScreenProps = {
  project: Project
  context: IssueContext
  documentId?: string
  view?: 'history' | 'deleted'
}

export function DocsScreen({ project, context, documentId, view }: DocsScreenProps) {
  const { workspace } = context
  const { data: documents } = useSuspenseQuery(documentsQuery(project.id))
  const { data: deleted } = useSuspenseQuery(deletedDocumentsQuery(project.id))
  const [justDeleted, setJustDeleted] = useState<DocumentSummary>()
  const closeUndo = useCallback(() => setJustDeleted(undefined), [])
  const isShowingDeleted = view === 'deleted'
  const selected = isShowingDeleted
    ? undefined
    : (documents.find(({ id }) => id === documentId) ?? documents[0])
  const isChosen = isShowingDeleted || (selected && selected.id === documentId)
  const hasList = documents.length + deleted.length > 0
  const list = useListToggle()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const create = useMutation({
    mutationFn: () => createDocument(project.id),
    onSuccess: async ({ id }) => {
      await queryClient.invalidateQueries(documentsQuery(project.id))
      await navigate({ to: '.', search: { doc: id } })
    },
  })
  const newDoc = (
    <Button look="main" disabled={create.isPending} onClick={() => create.mutate()}>
      New doc
    </Button>
  )

  const toggleLabel = list.isOpen ? 'Hide the docs list' : 'Show the docs list'
  const listToggle = hasList && (
    <Button
      look="bare"
      size="icon"
      aria-label={toggleLabel}
      aria-controls="docs-list"
      aria-expanded={list.isOpen}
      title={`${toggleLabel} (⌘.)`}
      onClick={list.toggle}
      className="@max-xl:hidden"
    >
      <Icon name="list" />
    </Button>
  )

  const noDocs = (
    <div className="mx-auto flex max-w-sm flex-col items-start px-5 pt-[20vh]">
      <Icon name="document" className="size-5 text-ink-muted" />
      <h2 className="mt-4 text-xl font-semibold tracking-tight">No docs yet</h2>
      <p className="mt-1.5 text-[15px] leading-6 font-normal text-ink-soft">
        Keep notes, plans and decisions next to the work. Select any line to turn it into an issue.
      </p>
    </div>
  )

  return (
    <ProjectShell
      workspace={workspace}
      project={project}
      actions={
        <>
          {listToggle}
          {newDoc}
        </>
      }
    >
      {create.error && (
        <p role="alert" className="px-5 py-3 text-danger">
          {create.error.message}
        </p>
      )}
      {hasList ? (
        <div className="flex h-full">
          <ListPanel isOpen={list.isOpen} className={isChosen ? '@max-xl:hidden' : ''}>
            <DocumentList
              documents={documents}
              deletedCount={deleted.length}
              selectedId={selected?.id}
              isShowingDeleted={isShowingDeleted}
              people={workspace.people}
            />
          </ListPanel>
          <div
            className={`min-w-0 flex-1 scroll-fade overflow-y-auto ${isChosen ? '' : '@max-xl:hidden'}`}
          >
            {isShowingDeleted && <DeletedDocs documents={deleted} context={context} />}
            {!selected && !isShowingDeleted && noDocs}
            {selected && view === 'history' && (
              <HistoryScreen
                key={selected.id}
                documentId={selected.id}
                projectId={project.id}
                context={context}
              />
            )}
            {selected && !view && (
              <Suspense>
                <DocumentEditor
                  key={selected.id}
                  documentId={selected.id}
                  projectId={project.id}
                  context={context}
                  actions={
                    <DocumentActions
                      document={selected}
                      onDeleted={() => setJustDeleted(selected)}
                    />
                  }
                />
              </Suspense>
            )}
          </div>
        </div>
      ) : (
        noDocs
      )}
      <UndoDocument document={justDeleted} onClose={closeUndo} />
    </ProjectShell>
  )
}
