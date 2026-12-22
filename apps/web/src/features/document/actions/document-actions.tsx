import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import type { ArrangeDocumentInput } from '@tracker/contract'
import { Button } from '../../../shared/ui/button.tsx'
import { Icon } from '../../../shared/ui/icon.tsx'
import type { Workspace } from '../../team/workspace-queries.ts'
import { arrangeDocument, type DocumentSummary, deleteDocument } from '../documents-query.ts'
import { MoveDocument, tightOnPhones } from './move-document.tsx'

type DocumentActionsProps = {
  document: DocumentSummary
  projectId: string | null
  workspace: Workspace
  onDeleted: () => void
}

export function DocumentActions(props: DocumentActionsProps) {
  const { document, projectId, workspace, onDeleted } = props
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const reload = () => queryClient.invalidateQueries({ queryKey: ['documents'] })
  const arrange = useMutation({
    mutationFn: (input: ArrangeDocumentInput) => arrangeDocument(document.id, input),
    onSettled: reload,
  })
  const remove = useMutation({
    mutationFn: () => deleteDocument(document.id),
    onSuccess: async () => {
      onDeleted()
      await reload()
      await navigate({ to: '.', search: {}, replace: true })
      queryClient.removeQueries({ queryKey: ['document', document.id] })
    },
  })
  const isDecision = document.kind === 'decision'
  const error = arrange.error ?? remove.error

  return (
    <div className="flex flex-wrap items-center gap-1">
      <Button
        look="bare"
        className={tightOnPhones}
        onClick={() => arrange.mutate({ isPinned: !document.isPinned })}
      >
        <Icon name={document.isPinned ? 'unpin' : 'pin'} />
        {document.isPinned ? 'Unpin' : 'Pin'}
      </Button>
      <Button
        look="bare"
        className={tightOnPhones}
        onClick={() => arrange.mutate({ kind: isDecision ? 'note' : 'decision' })}
      >
        <Icon name={isDecision ? 'document' : 'decision'} />
        {isDecision ? 'Mark as note' : 'Mark as decision'}
      </Button>
      <MoveDocument documentId={document.id} projectId={projectId} workspace={workspace} />
      <Button
        look="bare"
        size="icon"
        aria-label="Delete doc"
        title="Delete doc"
        disabled={remove.isPending}
        onClick={() => remove.mutate()}
      >
        <Icon name="trash" />
      </Button>
      {error && (
        <span role="alert" className="text-danger">
          {error.message}
        </span>
      )}
    </div>
  )
}
