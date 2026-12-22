// Sub-issues are one level deep here, so deeper ones move up to the highest issue that comes along.
// A parent always goes before its sub-issues, because issues are sent in several parts.
import type { IssueStatus } from '../issue.ts'
import type { ImportedIssue, ImportIssuesInput } from './import-issues.ts'
import type { LinearIssue } from './read-linear.ts'

const longest = { title: 200, description: 20_000, project: 80, label: 40, labels: 20 }

const namedStatuses: [RegExp, IssueStatus | null][] = [
  [/cancel|duplicate|won.?t/i, null],
  [/backlog|triage|icebox|someday/i, 'backlog'],
  [/to.?do|unstarted|not started|ready|planned|next/i, 'todo'],
  [/review|\bqa\b|test|verif/i, 'in-review'],
  [/progress|doing|started/i, 'in-progress'],
  [/done|complete|shipped|released|merged/i, 'done'],
]

export function guessStatus(name: string, issues: LinearIssue[]): IssueStatus | null {
  const isMostly = (has: (issue: LinearIssue) => boolean) =>
    issues.filter(has).length > issues.length / 2
  if (isMostly(({ isCanceled }) => isCanceled)) return null
  if (isMostly(({ finishedAt }) => finishedAt !== null)) return 'done'
  const named = namedStatuses.find(([words]) => words.test(name))
  if (named) return named[1]
  return isMostly(({ hasStarted }) => hasStarted) ? 'in-progress' : 'todo'
}

type ImportChoices = {
  readStatus: (statusName: string) => IssueStatus | null
  readPerson: (person: string) => string | null
}

const shorten = (text: string, length: number) => text.slice(0, length).trim()

function describeProject(name: string, issues: ImportedIssue[]): ImportIssuesInput['projects'][0] {
  const statuses = issues.filter((issue) => issue.projectName === name).map(({ status }) => status)
  if (statuses.every((status) => status === 'done')) return { name, status: 'done' }
  const hasStarted = statuses.some((status) => status !== 'backlog' && status !== 'todo')
  return { name, status: hasStarted ? 'in-progress' : 'planned' }
}

export function planImport(source: LinearIssue[], { readStatus, readPerson }: ImportChoices) {
  const byKey = new Map(source.map((issue) => [issue.key, issue]))
  const comesAlong = (issue: LinearIssue) => readStatus(issue.statusName) !== null

  function findTop({ key, parentKey }: LinearIssue) {
    const seen = new Set([key])
    let top: string | null = null
    let next = parentKey
    while (next && !seen.has(next)) {
      seen.add(next)
      const parent = byKey.get(next)
      if (!parent || comesAlong(parent)) top = next
      next = parent?.parentKey ?? null
    }
    return top
  }

  const planned = new Map<string, ImportedIssue>()
  function plan(issue: LinearIssue) {
    const status = readStatus(issue.statusName)
    if (!status || planned.has(issue.key)) return
    const parentKey = findTop(issue)
    const parent = parentKey ? byKey.get(parentKey) : undefined
    if (parent && findTop(parent) === null) plan(parent)
    planned.set(issue.key, {
      key: issue.key,
      title: shorten(issue.title, longest.title),
      description: shorten(issue.description, longest.description),
      status,
      priority: issue.priority,
      holderId: issue.assignee ? readPerson(issue.assignee) : null,
      creatorId: issue.creator ? readPerson(issue.creator) : null,
      projectName: shorten(issue.projectName, longest.project) || null,
      labelNames: issue.labelNames
        .slice(0, longest.labels)
        .map((name) => shorten(name, longest.label)),
      parentKey,
      dueOn: issue.dueOn,
      createdAt: issue.createdAt,
      finishedAt: issue.finishedAt,
    })
  }
  const oldestFirst = [...byKey.values()].sort((one, other) =>
    (one.createdAt ?? '').localeCompare(other.createdAt ?? ''),
  )
  for (const issue of oldestFirst) plan(issue)

  const issues = [...planned.values()]
  const projectNames = new Set(issues.flatMap(({ projectName }) => projectName ?? []))
  const waits = issues.flatMap(({ key }) =>
    [...new Set(byKey.get(key)?.blockedByKeys)]
      .filter((waitsOnKey) => waitsOnKey !== key && planned.has(waitsOnKey))
      .map((waitsOnKey) => ({ key, waitsOnKey })),
  )
  return {
    issues,
    waits,
    projects: [...projectNames].map((name) => describeProject(name, issues)),
    labelNames: [...new Set(issues.flatMap(({ labelNames }) => labelNames))],
    shortenedCount: issues.filter(({ key, title, description }) => {
      const before = byKey.get(key)
      return before && (before.title !== title || before.description !== description)
    }).length,
  }
}
