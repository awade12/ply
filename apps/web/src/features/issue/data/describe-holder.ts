import { shortenName } from '../../person/describe-person.ts'
import type { Person } from '../../team/workspace-queries.ts'
import { isWaiting } from '../wait/use-waits.ts'
import type { IssueContext } from './issue-context.ts'
import type { Issue } from './issue-queries.ts'

const dayMilliseconds = 86_400_000

const startOfDay = (date: Date) => new Date(date).setHours(0, 0, 0, 0)

export const countDays = (since: string) =>
  Math.round((startOfDay(new Date()) - startOfDay(new Date(since))) / dayMilliseconds)

export function describeDays(days: number) {
  if (days < 1) return 'today'
  return days === 1 ? '1 day' : `${days} days`
}

type Context = { holder?: Person; userId: string; stuckAfterDays: number | null }

export const describeMissing = ({ workspace }: IssueContext) =>
  workspace.isLimited ? 'You can’t see this issue.' : 'This issue was deleted.'

export function describeHolder(issue: Issue, { holder, userId, stuckAfterDays }: Context) {
  if (!holder || !issue.heldSince) return { text: 'No one yet', tone: 'text-ink-muted' }

  if (isWaiting(issue)) {
    const owner = holder.id === userId ? 'You' : shortenName(holder)
    return { text: `${owner}, not yet`, tone: 'text-ink-muted' }
  }

  const days = countDays(issue.heldSince)
  const isDone = issue.status === 'done'
  const isYours = holder.id === userId && !isDone
  const isStuck = !isDone && stuckAfterDays !== null && days >= stuckAfterDays

  const name = isYours ? 'Your move' : shortenName(holder)
  const tone = isStuck ? 'text-stuck' : isYours ? 'text-accent' : 'text-ink-soft'
  return { text: `${name}, ${describeDays(days)}`, tone }
}
