// While a card is held, and until the server has answered, the board shows the order made by hand.
// A drop keeps the order on screen. Working it out again on release could move the card once more.
import { move } from '@dnd-kit/helpers'
import type { DragEndEvent, DragOverEvent } from '@dnd-kit/react'
import { type IssueStatus, issueStatuses } from '@tracker/contract'
import { useRef, useState } from 'react'
import type { Issue } from '../data/issue-queries.ts'
import { useChangeIssue } from '../data/use-change-issue.ts'

type Order = Record<IssueStatus, string[]>

const newestFirst = (one: Issue, other: Issue) =>
  (other.finishedAt ?? '').localeCompare(one.finishedAt ?? '')

function readOrder(issues: Issue[]): Order {
  const pick = (status: IssueStatus) => {
    const inColumn = issues.filter((issue) => issue.status === status)
    return (status === 'done' ? inColumn.sort(newestFirst) : inColumn).map(({ id }) => id)
  }
  return {
    backlog: pick('backlog'),
    todo: pick('todo'),
    'in-progress': pick('in-progress'),
    'in-review': pick('in-review'),
    done: pick('done'),
  }
}

function choosePosition(issue: Issue, above?: Issue, below?: Issue) {
  if (above && below) return (above.position + below.position) / 2
  if (above) return above.position + 1
  return below ? below.position - 1 : issue.position
}

type BoardOrderOptions = {
  issues: Issue[]
  onStatusChange: (issueId: string, status: IssueStatus) => void
}

export function useBoardOrder({ issues, onStatusChange }: BoardOrderOptions) {
  const change = useChangeIssue()
  const saved = readOrder(issues)
  const [held, setHeld] = useState<Order>()
  const latest = useRef(saved)
  const dragCount = useRef(0)
  const find = (id?: string) => issues.find((issue) => issue.id === id)

  function start() {
    dragCount.current += 1
    latest.current = held ?? saved
    setHeld(latest.current)
  }

  function preview(event: DragOverEvent) {
    latest.current = move(latest.current, event)
    setHeld(latest.current)
  }

  async function drop(event: DragEndEvent) {
    const order = event.canceled ? saved : latest.current
    const issue = find(String(event.operation.source?.id))
    const status = issueStatuses.find((name) => issue && order[name].includes(issue.id))
    if (!issue || !status || order[status].join() === saved[status].join()) {
      setHeld(undefined)
      return
    }
    const column = order[status]
    const index = column.indexOf(issue.id)
    const position = choosePosition(issue, find(column[index - 1]), find(column[index + 1]))
    const hasMoved = issue.status !== status
    const thisDrag = dragCount.current

    setHeld(order)
    if (hasMoved) onStatusChange(issue.id, status)
    try {
      await change.mutateAsync({
        issueId: issue.id,
        change: hasMoved ? { status, position } : { position },
      })
    } finally {
      if (dragCount.current === thisDrag) setHeld(undefined)
    }
  }

  return { order: held ?? saved, error: change.error, start, preview, drop }
}
