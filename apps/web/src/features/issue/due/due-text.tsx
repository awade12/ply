import { describeDue, type Issue, isLate } from '@tracker/client'

export function DueText({ issue }: { issue: Issue }) {
  const { dueOn, status } = issue
  if (!dueOn || status === 'done') return null
  const text = describeDue(dueOn)
  const tone = isLate(issue) ? 'text-urgent' : text === 'Today' ? 'text-ink' : 'text-ink-soft'
  return (
    <span title="Due" className={`shrink-0 text-xs whitespace-nowrap ${tone}`}>
      {text}
    </span>
  )
}
