import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { stripMarkdown } from '@tracker/contract'
import { AnimatePresence, motion } from 'motion/react'
import { Avatar } from '../../../shared/ui/avatar.tsx'
import { Button } from '../../../shared/ui/button.tsx'
import { finishMention } from '../../issue/data/comment-queries.ts'
import type { Workspace } from '../../team/workspace-queries.ts'
import type { Mention } from '../moves-query.ts'

type MentionListProps = { mentions: Mention[]; workspace: Workspace }

export function MentionList({ mentions, workspace }: MentionListProps) {
  return (
    <AnimatePresence initial={false}>
      {mentions.length > 0 && (
        <motion.section layout exit={{ opacity: 0 }} className="pb-8">
          <h2 className="text-ink-muted">Mentioned you</h2>
          <ul className="mt-3 flex flex-col gap-5">
            <AnimatePresence initial={false} mode="popLayout">
              {mentions.map((mention) => (
                <motion.li key={mention.commentId} layout exit={{ opacity: 0, x: 40 }}>
                  <MentionItem mention={mention} workspace={workspace} />
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </motion.section>
      )}
    </AnimatePresence>
  )
}

function MentionItem({ mention, workspace }: { mention: Mention; workspace: Workspace }) {
  const { commentId, actorId, text, teamCode, number, title } = mention
  const actor = workspace.people.find(({ id }) => id === actorId)
  const queryClient = useQueryClient()
  const finish = useMutation({
    mutationFn: () => finishMention(commentId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['moves'] }),
  })
  return (
    <div className="flex items-start gap-4">
      <Avatar person={actor} size="large" />
      <Link
        to="/$workspace/$team/$number"
        params={{ workspace: workspace.slug, team: teamCode, number: String(number) }}
        hash={`comment-${commentId}`}
        className="min-w-0 flex-1"
      >
        <p className="truncate font-normal text-ink-muted">
          <span className="font-medium text-ink-soft">{actor?.name ?? 'Someone'}</span> in {title}
        </p>
        <p className="mt-0.5 line-clamp-3 text-sm leading-[22px] font-normal wrap-anywhere">
          {stripMarkdown(text)}
        </p>
        {finish.error && (
          <p role="alert" className="text-danger">
            {finish.error.message}
          </p>
        )}
      </Link>
      <Button look="bare" disabled={finish.isPending} onClick={() => finish.mutate()}>
        Got it
      </Button>
    </div>
  )
}
