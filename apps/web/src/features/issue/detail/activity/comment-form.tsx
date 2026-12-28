import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { Button } from '../../../../shared/ui/button.tsx'
import { Icon } from '../../../../shared/ui/icon.tsx'
import {
  MarkdownEditor,
  type MarkdownHandle,
} from '../../../../shared/writing/markdown/markdown-editor.tsx'
import { listMentionable } from '../../../person/describe-person.ts'
import { addComment } from '../../data/comment-queries.ts'
import type { IssueContext } from '../../data/issue-context.ts'
import { type Issue, uploadIssueImage } from '../../data/issue-queries.ts'

export function CommentForm({ issue, context }: { issue: Issue; context: IssueContext }) {
  const [text, setText] = useState('')
  const editor = useRef<MarkdownHandle>(null)
  const queryClient = useQueryClient()
  const send = useMutation({
    mutationFn: () => addComment(issue.id, text),
    onSuccess: async () => {
      setText('')
      editor.current?.show('')
      await queryClient.invalidateQueries({ queryKey: ['issue'] })
    },
  })

  function submit() {
    if (text && !send.isPending) send.mutate()
  }

  return (
    <div className="mt-3">
      <div className="flex items-end gap-2 rounded-[10px] border border-line-strong bg-raised p-2.5 pl-3.5 transition-colors focus-within:border-accent">
        <div className="scroll-fade max-h-80 min-w-0 flex-1 overflow-y-auto [&_img]:max-h-40">
          <MarkdownEditor
            ref={editor}
            label="Leave a comment"
            placeholder="Leave a comment, or type @ to ask someone"
            people={listMentionable(context.workspace.people, context.userId, issue.teamId)}
            uploadImage={(file) => uploadIssueImage(issue.teamId, file)}
            onChange={setText}
            onSubmit={submit}
            className="py-0.5 text-ink"
          />
        </div>
        <Button
          onClick={submit}
          look={text ? 'main' : 'quiet'}
          size="icon"
          aria-label="Send comment"
          title="Send (⌘Enter)"
          disabled={!text || send.isPending}
        >
          <Icon name="send" />
        </Button>
      </div>
      {send.error && (
        <p role="alert" className="mt-2 text-danger">
          {send.error.message}
        </p>
      )}
    </div>
  )
}
