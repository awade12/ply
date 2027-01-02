import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import type { DocumentSummary } from '@tracker/client'
import { UndoMessage } from '../../../shared/window/undo-message.tsx'
import { restoreDocument } from '../documents-query.ts'

type UndoDocumentProps = { document?: DocumentSummary; onClose: () => void }

export function UndoDocument({ document, onClose }: UndoDocumentProps) {
  const client = useQueryClient()
  const navigate = useNavigate()
  const undo = useMutation({
    mutationFn: restoreDocument,
    onSuccess: async (_restored, documentId) => {
      await client.invalidateQueries({ queryKey: ['documents'] })
      await navigate({ to: '.', search: { doc: documentId } })
      onClose()
    },
  })

  return (
    <UndoMessage
      deletedId={document?.id}
      text={undo.error?.message ?? `${document?.title || 'Untitled'} deleted`}
      isBusy={undo.isPending}
      onUndo={() => document && undo.mutate(document.id)}
      onClose={onClose}
    />
  )
}
