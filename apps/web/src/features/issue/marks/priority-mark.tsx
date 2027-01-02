import { litBars, priorityBars, priorityLabels } from '@tracker/client'
import type { IssuePriority } from '@tracker/contract'

export function PriorityMark({ priority }: { priority: IssuePriority }) {
  return (
    <svg
      viewBox="0 0 16 16"
      role="img"
      aria-label={priorityLabels[priority]}
      className="size-4 shrink-0 text-ink-soft"
    >
      {priority === 'urgent' ? (
        <>
          <rect x="2" y="2" width="12" height="12" rx="3" className="fill-urgent" />
          <path
            d="M8 5V8.5M8 10.9V11"
            className="stroke-panel"
            strokeWidth="1.7"
            strokeLinecap="round"
          />
        </>
      ) : (
        priorityBars.map(({ x, height }, index) => (
          <rect
            key={x}
            x={x}
            y={13 - height}
            width="3"
            height={height}
            rx="1"
            fill="currentColor"
            opacity={index < litBars[priority] ? 1 : 0.25}
          />
        ))
      )}
    </svg>
  )
}
