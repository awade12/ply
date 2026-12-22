import { useRouterState } from '@tanstack/react-router'
import { AnimatePresence } from 'motion/react'
import { useState } from 'react'
import { UnfoldItem } from '../../../../shared/motion/unfold-item.tsx'
import type { IssueContext } from '../../data/issue-context.ts'
import type { IssueEvent } from '../../data/issue-queries.ts'
import { type EventGroup, groupEvents } from './group-events.ts'
import { ActivityItem } from './item/activity-item.tsx'

const recentCount = 8

type ActivityListProps = {
  events: IssueEvent[]
  teamId: string
  context: IssueContext
  onDeleted: (commentId: number) => void
}

export function ActivityList({ events, teamId, context, onDeleted }: ActivityListProps) {
  const [openIds, setOpenIds] = useState<number[]>([])
  const linked = useRouterState({ select: ({ location }) => location.hash })
  const groups = groupEvents(events)
  const [hasOlder, setHasOlder] = useState(() =>
    groups.slice(0, -recentCount).some(({ latest }) => `comment-${latest.id}` === linked),
  )
  const isLong = groups.length > recentCount + 2
  const olderCount = groups.length - recentCount
  const shown = isLong && !hasOlder ? groups.slice(-recentCount) : groups

  function renderGroup({ latest, earlier }: EventGroup) {
    const [first] = earlier
    const isOpen = first !== undefined && openIds.includes(first.id)
    const toggle = () =>
      first && setOpenIds(isOpen ? openIds.filter((id) => id !== first.id) : [...openIds, first.id])
    return [
      first && isOpen && (
        <UnfoldItem key={`earlier-${first.id}`}>
          <ol>
            {earlier.map((event) => (
              <li key={event.id}>
                <ActivityItem
                  event={event}
                  teamId={teamId}
                  context={context}
                  onDeleted={onDeleted}
                />
              </li>
            ))}
          </ol>
        </UnfoldItem>
      ),
      <UnfoldItem key={latest.id}>
        <ActivityItem
          event={latest}
          teamId={teamId}
          context={context}
          onDeleted={onDeleted}
          earlier={first && { count: earlier.length, isOpen, onToggle: toggle }}
        />
      </UnfoldItem>,
    ]
  }

  return (
    <>
      {isLong && (
        <button
          type="button"
          aria-expanded={hasOlder}
          onClick={() => setHasOlder(!hasOlder)}
          className="mb-1 h-8 text-ink-soft transition-colors hover:text-ink"
        >
          {hasOlder ? 'Show only recent' : `Show ${olderCount} older`}
        </button>
      )}
      <ol className="flex flex-col">
        <AnimatePresence initial={false}>{shown.flatMap(renderGroup)}</AnimatePresence>
      </ol>
    </>
  )
}
