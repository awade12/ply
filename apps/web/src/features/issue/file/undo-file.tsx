import { useMutation, useQueryClient } from '@tanstack/react-query'
import { UndoMessage } from '../../../shared/window/undo-message.tsx'
import { restoreFile } from './file-queries.ts'

export function UndoFile({ fileId, onClose }: { fileId?: string; onClose: () => void }) {
  const queryClient = useQueryClient()
  const undo = useMutation({
    mutationFn: restoreFile,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['issue'] })
      onClose()
    },
  })
  return (
    <UndoMessage
      deletedId={fileId}
      text={undo.error?.message ?? 'File removed'}
      isBusy={undo.isPending}
      onUndo={() => fileId && undo.mutate(fileId)}
      onClose={onClose}
    />
  )
}
