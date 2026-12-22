import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Button } from '../../../../../shared/ui/button.tsx'
import { Icon } from '../../../../../shared/ui/icon.tsx'
import { deleteComment } from '../../../data/comment-queries.ts'

type CommentActionsProps = { commentId: number; onEdit: () => void; onDeleted: () => void }

export function CommentActions({ commentId, onEdit, onDeleted }: CommentActionsProps) {
  const queryClient = useQueryClient()
  const remove = useMutation({
    mutationFn: () => deleteComment(commentId),
    onSuccess: async () => {
      onDeleted()
      await queryClient.invalidateQueries({ queryKey: ['issue'] })
    },
  })
  return (
    <div className="-my-1 ml-auto flex shrink-0 items-center transition-opacity pointer-fine:not-group-hover:not-group-focus-within:opacity-0">
      {remove.error && (
        <span role="alert" className="mr-2 text-danger">
          {remove.error.message}
        </span>
      )}
      <Button
        look="bare"
        size="icon"
        aria-label="Edit comment"
        title="Edit comment"
        onClick={onEdit}
      >
        <Icon name="edit" />
      </Button>
      <Button
        look="bare"
        size="icon"
        aria-label="Delete comment"
        title="Delete comment"
        disabled={remove.isPending}
        onClick={() => remove.mutate()}
      >
        <Icon name="trash" />
      </Button>
    </div>
  )
}
