import type { Cycle, Issue } from '../api/work.ts'
import { countDaysUntil, formatDay, readDay } from '../words/days.ts'

export const findOpenCycle = (cycles: Cycle[] | undefined) =>
  cycles?.find(({ finishedAt }) => !finishedAt)

export const describeDates = ({ startsOn, endsOn }: Cycle) =>
  `${formatDay(readDay(startsOn))} to ${formatDay(readDay(endsOn))}`

const describeDays = (count: number) => `${count} ${count === 1 ? 'day' : 'days'}`

export function describeTimeLeft({ endsOn }: Cycle) {
  const days = countDaysUntil(endsOn)
  if (days === 0) return { text: 'Last day', isOver: false }
  if (days > 0) return { text: `${describeDays(days)} left`, isOver: false }
  return { text: `${describeDays(-days)} over`, isOver: true }
}

export function countProgress(issues: Issue[]) {
  const doneCount = issues.filter(({ status }) => status === 'done').length
  const activeCount = issues.filter(({ status }) => status.startsWith('in-')).length
  return { doneCount, activeCount, issueCount: issues.length }
}

export function describeLeftovers(count: number, cycle: Cycle) {
  const next = cycle.number + 1
  if (count === 0) {
    return {
      title: `Finish cycle ${cycle.number}?`,
      text: 'Everything in it is done.',
      carry: `Finish and start cycle ${next}`,
    }
  }
  return {
    title: count === 1 ? "1 issue isn't done." : `${count} issues aren't done.`,
    text: 'Carry them into the next cycle, or leave them without one.',
    carry: `Carry over to cycle ${next}`,
  }
}
