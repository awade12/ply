import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { Button } from '../../../../../shared/ui/button.tsx'
import { Icon } from '../../../../../shared/ui/icon.tsx'
import { deleteComment } from '../../../data/comment-queries.ts'

type CommentActionsProps = {
  commentId: number
  isMine: boolean
  children: ReactNode
  onEdit: () => void
  onDeleted: () => void
}

export function CommentActions(props: CommentActionsProps) {
  const { commentId, isMine, children, onEdit, onDeleted } = props
  const queryClient = useQueryClient()
  const remove = useMutation({
    mutationFn: () => deleteComment(commentId),
    onSuccess: async () => {
      onDeleted()
      await queryClient.invalidateQueries({ queryKey: ['issue'] })
    },
  })
  return (
    <div className="-my-1 ml-auto flex shrink-0 items-center transition-opacity pointer-fine:not-group-hover:not-group-focus-within:not-has-data-popup-open:opacity-0">
      {remove.error && (
        <span role="alert" className="mr-2 text-danger">
          {remove.error.message}
        </span>
      )}
      {children}
      {isMine && (
        <>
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
        </>
      )}
    </div>
  )
}
