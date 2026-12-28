import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Button } from '../../../../../shared/ui/button.tsx'
import { MarkdownEditor } from '../../../../../shared/writing/markdown/markdown-editor.tsx'
import { MarkdownText } from '../../../../../shared/writing/markdown/markdown-text.tsx'
import { listMentionable } from '../../../../person/describe-person.ts'
import { editComment } from '../../../data/comment-queries.ts'
import type { IssueContext } from '../../../data/issue-context.ts'
import { uploadIssueImage } from '../../../data/issue-queries.ts'

type CommentTextProps = {
  commentId: number
  teamId: string
  text: string
  context: IssueContext
  isEditing: boolean
  onClose: () => void
}

export function CommentText({ isEditing, ...props }: CommentTextProps) {
  if (!isEditing) return <MarkdownText text={props.text} className="mt-1 text-ink" />
  return <CommentEditor {...props} />
}

function CommentEditor(props: Omit<CommentTextProps, 'isEditing'>) {
  const { commentId, teamId, text, context, onClose } = props
  const [draft, setDraft] = useState(text)
  const queryClient = useQueryClient()
  const save = useMutation({
    mutationFn: () => editComment(commentId, draft),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['issue'] })
      onClose()
    },
  })

  function submit() {
    if (!draft || save.isPending) return
    if (draft === text) onClose()
    else save.mutate()
  }

  return (
    <div className="mt-1">
      <MarkdownEditor
        label="Edit comment"
        startText={text}
        startsFocused
        people={listMentionable(context.workspace.people, context.userId, teamId)}
        uploadImage={(file) => uploadIssueImage(teamId, file)}
        onChange={setDraft}
        onSubmit={submit}
        onCancel={onClose}
        className="text-ink"
      />
      <div className="mt-2 flex items-center gap-1.5">
        <Button
          look="main"
          title="Save (⌘Enter)"
          disabled={!draft || save.isPending}
          onClick={submit}
        >
          Save
        </Button>
        <Button look="bare" title="Cancel (Esc)" onClick={onClose}>
          Cancel
        </Button>
        {save.error && (
          <span role="alert" className="text-danger">
            {save.error.message}
          </span>
        )}
      </div>
    </div>
  )
}
