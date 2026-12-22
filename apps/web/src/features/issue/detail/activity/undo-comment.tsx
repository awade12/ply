import { useMutation, useQueryClient } from '@tanstack/react-query'
import { UndoMessage } from '../../../../shared/window/undo-message.tsx'
import { restoreComment } from '../../data/comment-queries.ts'

export function UndoComment({ commentId, onClose }: { commentId?: number; onClose: () => void }) {
  const queryClient = useQueryClient()
  const undo = useMutation({
    mutationFn: restoreComment,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['issue'] })
      onClose()
    },
  })
  return (
    <UndoMessage
      deletedId={commentId}
      text={undo.error?.message ?? 'Comment deleted'}
      isBusy={undo.isPending}
      onUndo={() => commentId !== undefined && undo.mutate(commentId)}
      onClose={onClose}
    />
  )
}
