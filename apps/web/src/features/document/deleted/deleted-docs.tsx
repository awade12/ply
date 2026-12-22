import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { keepDeletedDays } from '@tracker/contract'
import { AnimatePresence } from 'motion/react'
import { DeletedRow } from '../../deleted/deleted-row.tsx'
import type { IssueContext } from '../../issue/data/issue-context.ts'
import { PageMark } from '../../notes/look/page-mark.tsx'
import { type DeletedDocument, restoreDocument } from '../documents-query.ts'

type DeletedDocsProps = {
  documents: DeletedDocument[]
  context: IssueContext
  word?: 'doc' | 'note'
}

export function DeletedDocs({ documents, context, word = 'doc' }: DeletedDocsProps) {
  const client = useQueryClient()
  const navigate = useNavigate()
  const restore = useMutation({
    mutationFn: restoreDocument,
    onSuccess: async (_restored, documentId) => {
      await client.invalidateQueries({ queryKey: ['documents'] })
      await navigate({ to: '.', search: { doc: documentId } })
    },
  })

  return (
    <section className="mx-auto max-w-[720px] px-5 pt-11">
      <h2 className="text-title font-semibold">Deleted {word}s</h2>
      <p className="mt-2 mb-5 font-normal text-ink-soft">
        You can bring a {word} back for {keepDeletedDays} days. After that it's gone for good.
      </p>
      {restore.error && (
        <p role="alert" className="mb-3 text-danger">
          {restore.error.message}
        </p>
      )}
      <ul>
        <AnimatePresence initial={false}>
          {documents.map(({ id, title, kind, icon, deletedAt, deleterId }) => (
            <DeletedRow
              key={id}
              mark={<PageMark page={{ icon, kind }} className="text-ink-muted" />}
              title={title || 'Untitled'}
              deletedAt={deletedAt}
              deleterId={deleterId}
              context={context}
              isBusy={restore.isPending}
              onRestore={() => restore.mutate(id)}
            />
          ))}
        </AnimatePresence>
      </ul>
      {documents.length === 0 && (
        <p className="font-normal text-ink-muted">
          Nothing here. {word === 'note' ? 'Notes' : 'Docs'} you delete will show up.
        </p>
      )}
    </section>
  )
}
