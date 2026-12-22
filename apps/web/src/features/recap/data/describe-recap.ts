import type { RecapWeek } from './recap-query.ts'
import { readThisWeek } from './weeks.ts'

const countIssues = (count: number) => (count === 1 ? '1 issue' : `${count} issues`)

export function describeResult({ week, doneCount }: RecapWeek, before?: RecapWeek) {
  const isRunning = week === readThisWeek()
  if (doneCount === 0)
    return isRunning ? 'Nothing done yet this week' : 'Nothing was done this week'
  const result = `${countIssues(doneCount)} done`
  if (isRunning) return `${result} so far`
  if (!before?.doneCount) return result
  const more = doneCount - before.doneCount
  if (more === 0) return `${result}, the same as the week before`
  return `${result}, ${Math.abs(more)} ${more > 0 ? 'more' : 'fewer'} than the week before`
}

export function describeDuration(days: number) {
  if (days >= 1) return `${days < 10 ? Number(days.toFixed(1)) : Math.round(days)}d`
  const hours = Math.round(days * 24)
  return hours >= 1 ? `${hours}h` : '<1h'
}
