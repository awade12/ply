import type { IssuePriority, IssueStatus } from '@tracker/contract'

export const statusTones: Record<IssueStatus, string> = {
  backlog: 'text-ink-muted',
  todo: 'text-ink-soft',
  'in-progress': 'text-progress',
  'in-review': 'text-review',
  done: 'text-accent',
}

export const statusFills: Record<IssueStatus, number> = {
  backlog: 0,
  todo: 0,
  'in-progress': 0.5,
  'in-review': 0.75,
  done: 1,
}

export const priorityBars = [
  { x: 2.5, height: 4 },
  { x: 6.5, height: 7 },
  { x: 10.5, height: 10 },
]

export const litBars: Record<IssuePriority, number> = {
  none: 0,
  low: 1,
  medium: 2,
  high: 3,
  urgent: 3,
}
