import { useState } from 'react'
import { Avatar } from '../../../../../shared/ui/avatar.tsx'
import type { IssueContext } from '../../../data/issue-context.ts'
import type { IssueEvent } from '../../../data/issue-queries.ts'
import { CommentActions } from './comment-actions.tsx'
import { ReactionList, ReactionPicker, useReactions } from './comment-reactions.tsx'
import { CommentText } from './comment-text.tsx'
import { describeEvent, describeTime } from './describe-event.ts'

type ActivityItemProps = {
  event: IssueEvent
  teamId: string
  context: IssueContext
  onDeleted: (commentId: number) => void
  earlier?: { count: number; isOpen: boolean; onToggle: () => void }
}

export function ActivityItem(props: ActivityItemProps) {
  const { event, teamId, context, onDeleted, earlier } = props
  const { people } = context.workspace
  const [isEditing, setIsEditing] = useState(false)
  const actor = people.find(({ id }) => id === event.actorId)
  const { action, note } = describeEvent(event, people)
  const isComment = event.kind === 'commented'
  const { toggle, error } = useReactions(event, context.userId)
  return (
    <div
      id={isComment ? `comment-${event.id}` : undefined}
      className={`group flex scroll-mt-24 gap-2.5 ${isComment ? 'py-3.5' : 'py-2'}`}
    >
      <Avatar person={actor} />
      <div className="min-w-0 flex-1 font-normal text-ink-muted">
        <div className="flex min-h-5 items-start gap-2">
          <p className="min-w-0 leading-5">
            <span className="font-medium text-ink">{actor?.name ?? 'Someone'}</span>{' '}
            {event.through && `with ${event.through} `}
            {action}
            <time dateTime={event.createdAt}>
              {(action || event.through) && ' · '}
              {describeTime(event.createdAt)}
            </time>
            {Boolean(event.detail.editedAt) && ' · edited'}
          </p>
          {isComment && !isEditing && (
            <CommentActions
              commentId={event.id}
              isMine={event.actorId === context.userId}
              onEdit={() => setIsEditing(true)}
              onDeleted={() => onDeleted(event.id)}
            >
              <ReactionPicker onPick={toggle} />
            </CommentActions>
          )}
        </div>
        {note && isComment && (
          <CommentText
            commentId={event.id}
            teamId={teamId}
            text={note}
            context={context}
            isEditing={isEditing}
            onClose={() => setIsEditing(false)}
          />
        )}
        {isComment && <ReactionList shown={event.reactions} context={context} onToggle={toggle} />}
        {error && (
          <p role="alert" className="mt-1 text-danger">
            {error.message}
          </p>
        )}
        {note && !isComment && (
          <p className="mt-1 text-sm leading-[22px] wrap-anywhere whitespace-pre-wrap text-ink-soft">
            {note}
          </p>
        )}
        {earlier && (
          <button
            type="button"
            aria-expanded={earlier.isOpen}
            onClick={earlier.onToggle}
            className="mt-1 block leading-5 text-ink-soft transition-colors hover:text-ink"
          >
            {earlier.isOpen ? 'Show less' : `+${earlier.count} earlier`}
          </button>
        )}
      </div>
    </div>
  )
}
