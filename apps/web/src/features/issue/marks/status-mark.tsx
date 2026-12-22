import type { IssueStatus } from '@tracker/contract'
import { motion } from 'motion/react'

export const statusLabels: Record<IssueStatus, string> = {
  backlog: 'Backlog',
  todo: 'Todo',
  'in-progress': 'In Progress',
  'in-review': 'In Review',
  done: 'Done',
}

const colors: Record<IssueStatus, string> = {
  backlog: 'text-ink-muted',
  todo: 'text-ink-soft',
  'in-progress': 'text-progress',
  'in-review': 'text-review',
  done: 'text-accent',
}

const fills: Record<IssueStatus, number> = {
  backlog: 0,
  todo: 0,
  'in-progress': 0.5,
  'in-review': 0.75,
  done: 1,
}

export function StatusMark({ status }: { status: IssueStatus }) {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={`size-4 shrink-0 ${colors[status]}`}>
      <circle
        cx="8"
        cy="8"
        r="6"
        fill={status === 'done' ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="1.5"
        strokeDasharray={status === 'backlog' ? '1.6 1.55' : undefined}
      />
      {status === 'done' ? (
        <motion.path
          d="M5.4 8.2L7.2 10L10.6 6.3"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          className="fill-none stroke-panel"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <motion.circle
          cx="8"
          cy="8"
          r="1.75"
          fill="none"
          stroke="currentColor"
          strokeWidth="3.5"
          transform="rotate(-90 8 8)"
          initial={false}
          animate={{ pathLength: fills[status], opacity: fills[status] ? 1 : 0 }}
        />
      )}
    </svg>
  )
}
