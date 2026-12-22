import { DragDropProvider } from '@dnd-kit/react'
import type { IssueStatus } from '@tracker/contract'
import { useState } from 'react'
import type { IssueContext } from '../data/issue-context.ts'
import type { Issue } from '../data/issue-queries.ts'
import { useSelection } from '../select/selection-context.tsx'
import type { ViewSearch } from '../view/view-search.ts'
import { BoardColumn } from './board-column.tsx'
import { ReviewPrompt } from './review-prompt.tsx'
import { useBoardOrder } from './use-board-order.ts'

const boardStatuses = ['backlog', 'todo', 'in-progress', 'in-review', 'done'] as const

type IssueBoardProps = {
  issues: Issue[]
  context: IssueContext
  scope: NonNullable<ViewSearch['scope']>
  onCreate: (status: IssueStatus) => void
}

export function IssueBoard({ issues, context, scope, onCreate }: IssueBoardProps) {
  const { selected } = useSelection()
  const [reviewId, setReviewId] = useState<string>()
  const underReview = issues.find(({ id, status }) => id === reviewId && status === 'in-review')
  const board = useBoardOrder({
    issues,
    onStatusChange: (id, status) => setReviewId(status === 'in-review' ? id : undefined),
  })
  const statuses = boardStatuses.filter(
    (status) => scope === 'all' || (status === 'backlog') === (scope === 'backlog'),
  )

  return (
    <DragDropProvider
      onDragStart={board.start}
      onDragOver={board.preview}
      onDragEnd={(event) => void board.drop(event).catch(() => undefined)}
    >
      {board.error && (
        <p role="alert" className="px-5 pt-3 text-danger">
          {board.error.message}
        </p>
      )}
      <div className="flex h-full min-h-0 overflow-x-auto px-2">
        {statuses.map((status) => (
          <BoardColumn
            key={status}
            status={status}
            issues={board.order[status].flatMap(
              (id) => issues.find((issue) => issue.id === id) ?? [],
            )}
            context={context}
            onCreate={() => onCreate(status)}
          />
        ))}
      </div>
      <ReviewPrompt
        issue={selected.length > 0 ? undefined : underReview}
        context={context}
        onClose={() => setReviewId(undefined)}
      />
    </DragDropProvider>
  )
}
