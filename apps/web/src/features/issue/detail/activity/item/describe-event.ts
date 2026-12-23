import { type IssueStatus, issueStatuses } from '@tracker/contract'
import type { Person } from '../../../../team/workspace-queries.ts'
import type { IssueEvent } from '../../../data/issue-queries.ts'
import { statusLabels } from '../../../marks/status-mark.tsx'

const isStatus = (value: unknown): value is IssueStatus =>
  issueStatuses.some((status) => status === value)

const readText = (value: unknown) => (typeof value === 'string' && value ? value : undefined)

function describePass(to: unknown, actorId: string | null, people: Person[]) {
  if (!to) return 'put this down'
  if (to === actorId) return 'took this'
  const holder = people.find(({ id }) => id === to)
  return `passed this to ${holder?.name ?? 'someone'}`
}

function describeFreed({ how, title }: IssueEvent['detail']) {
  if (how === 'cleared') return 'cleared the way, so this can start'
  return `${how === 'deleted' ? 'deleted' : 'finished'} “${title}”, so this can start`
}

const sortedAs: Record<string, string> = {
  ready: 'left this for anyone to pick up',
  backlog: 'kept this in the backlog',
  close: 'closed this because it no longer matters',
}

type Description = { action: string; note?: string }

export function describeEvent(event: IssueEvent, people: Person[]): Description {
  const { kind, actorId, detail } = event
  switch (kind) {
    case 'issue-created':
      return {
        action: detail.isRepeat
          ? 'set this to repeat, so here is the next one'
          : 'created the issue',
      }
    case 'issue-imported':
      return { action: `brought this in from Linear, where it was ${readText(detail.from)}` }
    case 'issue-passed':
      return {
        action: describePass(detail.to, actorId, people),
        note: readText(detail.nextStep),
      }
    case 'issue-freed':
      return { action: describeFreed(detail) }
    case 'status-changed':
      return {
        action: isStatus(detail.to) ? `moved this to ${statusLabels[detail.to]}` : 'moved this',
      }
    case 'issue-edited':
      return {
        action: Array.isArray(detail.fields)
          ? `changed the ${detail.fields.join(' and ')}`
          : 'changed the issue',
      }
    case 'issue-sorted':
      return { action: sortedAs[String(detail.answer)] ?? 'sorted this' }
    case 'issue-deleted':
      return { action: 'deleted this' }
    case 'issue-restored':
      return { action: 'brought this back' }
    case 'file-added':
      return { action: `added ${readText(detail.name)}` }
    case 'file-removed':
      return { action: `removed ${readText(detail.name)}` }
    case 'file-restored':
      return { action: `brought back ${readText(detail.name)}` }
    case 'commented':
      return { action: '', note: readText(detail.text) }
    default:
      return { action: 'made a change' }
  }
}

export function describeTime(createdAt: string) {
  const date = new Date(createdAt)
  const isToday = date.toDateString() === new Date().toDateString()
  return isToday
    ? date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
    : date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
}
