import type { IssuePriority } from '../issue.ts'
import { readCsv } from './read-csv.ts'
import { splitIssueKey } from './team-code.ts'

const priorities = new Map<string, IssuePriority>([
  ['urgent', 'urgent'],
  ['high', 'high'],
  ['medium', 'medium'],
  ['low', 'low'],
])

const issueKey = /[a-z0-9]+-\d+/i

function readMoment(text: string) {
  const date = new Date(text)
  return text && !Number.isNaN(date.getTime()) ? date.toISOString() : null
}

const readDay = (text: string) =>
  /^\d{4}-\d{2}-\d{2}/.exec(text)?.[0] ?? readMoment(text)?.slice(0, 10) ?? null

const readKey = (text: string) => issueKey.exec(text)?.[0].toUpperCase() ?? null

const readKeys = (text: string) => text.split(',').flatMap((part) => readKey(part) ?? [])

export function readLinearExport(text: string) {
  const [names = [], ...rows] = readCsv(text)
  const columns = new Map(names.map((name, index) => [name.trim().toLowerCase(), index]))
  if (!['id', 'title', 'status'].every((name) => columns.has(name))) {
    throw new Error('This isn’t an issue export from Linear. It needs ID, Title and Status.')
  }
  const issues = rows.flatMap((cells) => {
    const read = (name: string) => cells[columns.get(name) ?? -1]?.trim() ?? ''
    const key = readKey(read('id'))
    if (!key) return []
    const createdAt = readMoment(read('created'))
    return {
      key,
      team: read('team') || splitIssueKey(key).teamCode,
      teamCode: splitIssueKey(key).teamCode,
      title: read('title') || 'Untitled',
      description: read('description'),
      statusName: read('status'),
      priority: priorities.get(read('priority').toLowerCase()) ?? ('none' as const),
      assignee: read('assignee'),
      creator: read('creator'),
      projectName: read('project'),
      labelNames: read('labels')
        .split(',')
        .map((name) => name.trim())
        .filter(Boolean),
      parentKey: readKey(read('parent issue')),
      blockedByKeys: readKeys(read('blocked by')),
      dueOn: readDay(read('due date')),
      createdAt,
      hasStarted: Boolean(read('started')),
      finishedAt: readMoment(read('completed')),
      isCanceled: Boolean(read('canceled')),
    }
  })
  if (issues.length === 0) throw new Error('There are no issues in this file.')
  return issues
}

export type LinearIssue = ReturnType<typeof readLinearExport>[number]
