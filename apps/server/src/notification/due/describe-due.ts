import { findPlace } from '../tell-person.ts'
import type { DueIssue } from './load-due.ts'

const maxTitles = 4

const findDay = (days: number) => (days < 0 ? 'yesterday' : days === 0 ? 'today' : 'tomorrow')

export function describeDue(due: [DueIssue, ...DueIssue[]], appUrl: string, today: string) {
  const [first] = due
  const place = findPlace(appUrl, first.slug)
  const day = findDay(first.days)
  if (due.length === 1) {
    const name = `${first.code}-${first.number}`
    return {
      title: `${name} ${first.days < 0 ? 'was' : 'is'} due ${day}`,
      body: first.title,
      url: `${place}/${first.code}/${first.number}`,
      tag: `due-${first.issueId}`,
    }
  }
  const isOneDay = due.every(({ days }) => days === first.days)
  const rest = due.length - maxTitles
  const lines = due
    .slice(0, maxTitles)
    .map(({ title, days }) => (isOneDay ? title : `${title}, due ${findDay(days)}`))
  return {
    title: isOneDay
      ? `${due.length} issues ${first.days < 0 ? 'were' : 'are'} due ${day}`
      : `${due.length} of your issues are due`,
    body: [...lines, ...(rest > 0 ? [`and ${rest} more`] : [])].join('\n'),
    url: `${place}/your-move`,
    tag: `due-${first.slug}-${today}`,
  }
}
