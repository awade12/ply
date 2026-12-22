import { countDaysUntil, formatDay, readDay } from '../../../shared/date/days.ts'
import type { Issue } from '../data/issue-queries.ts'

const countInWords = (days: number) => (days === 1 ? '1 day' : `${days} days`)

export const isLate = ({ dueOn, status }: Pick<Issue, 'dueOn' | 'status'>) =>
  dueOn !== null && status !== 'done' && countDaysUntil(dueOn) < 0

export function describeDue(dueOn: string) {
  const days = countDaysUntil(dueOn)
  if (days < 0) return `${countInWords(-days)} late`
  if (days === 0) return 'Today'
  return days === 1 ? 'Tomorrow' : formatDay(readDay(dueOn))
}

export function describeDistance(dueOn: string) {
  const days = countDaysUntil(dueOn)
  return days < 2 ? describeDue(dueOn).toLowerCase() : `in ${countInWords(days)}`
}
