import { litBars, priorityBars, statusFills, statusTones } from '@tracker/client'
import type { IssuePriority, IssueStatus } from '@tracker/contract'
import { Circle, Path, Rect } from 'react-native-svg'
import { Box, Drawing, Shape } from './svg.ts'

const slice = 2 * Math.PI * 1.75

export function StatusMark({ status, size = 'size-5' }: { status: IssueStatus; size?: string }) {
  const isDone = status === 'done'
  const fill = statusFills[status]
  return (
    <Drawing viewBox="0 0 16 16" className={`shrink-0 ${size} ${statusTones[status]}`}>
      <Circle
        cx="8"
        cy="8"
        r="6"
        fill={isDone ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="1.5"
        strokeDasharray={status === 'backlog' ? '1.6 1.55' : undefined}
      />
      {isDone && (
        <Shape
          d="M5.4 8.2L7.2 10L10.6 6.3"
          fill="none"
          className="stroke-canvas"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {fill > 0 && !isDone && (
        <Circle
          cx="8"
          cy="8"
          r="1.75"
          fill="none"
          stroke="currentColor"
          strokeWidth="3.5"
          strokeDasharray={`${slice * fill} ${slice}`}
          transform="rotate(-90 8 8)"
        />
      )}
    </Drawing>
  )
}

type PriorityMarkProps = { priority: IssuePriority; className?: string }

export function PriorityMark({ priority, className = 'size-5' }: PriorityMarkProps) {
  if (priority === 'urgent') {
    return (
      <Drawing viewBox="0 0 16 16" className={`shrink-0 ${className}`}>
        <Box x="2" y="2" width="12" height="12" rx="3" className="fill-urgent" />
        <Shape
          d="M8 5V8.5M8 10.9V11"
          className="stroke-canvas"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
      </Drawing>
    )
  }
  return (
    <Drawing viewBox="0 0 16 16" className={`shrink-0 text-ink-soft ${className}`}>
      {priority === 'none' ? (
        <Path d="M3.5 8H12.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      ) : (
        priorityBars.map(({ x, height }, index) => (
          <Rect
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
    </Drawing>
  )
}
