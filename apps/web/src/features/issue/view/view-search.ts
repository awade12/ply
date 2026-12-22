import { type ViewFilters, viewFilters } from '@tracker/contract'
import { z } from 'zod'
import { countDaysUntil } from '../../../shared/date/days.ts'
import type { Issue } from '../data/issue-queries.ts'

const { shape } = viewFilters

export const viewSearch = z.object({
  layout: shape.layout.catch(undefined),
  scope: shape.scope.catch(undefined),
  holder: z.string().optional().catch(undefined),
  project: z.string().optional().catch(undefined),
  label: z.string().optional().catch(undefined),
  due: z.string().optional().catch(undefined),
  view: z.string().optional().catch(undefined),
})

export type ViewSearch = z.infer<typeof viewSearch>

export const nobody = 'nobody'

export type FilterKey = 'holder' | 'project' | 'label' | 'due'

export const hasFilters = ({ holder, project, label, due }: ViewSearch) =>
  Boolean(holder || project || label || due)

export const readFilters = ({ view: _, ...filters }: ViewSearch): ViewFilters => filters

export const isSameView = (search: ViewSearch, filters: ViewFilters) =>
  viewFilters.keyof().options.every((key) => search[key] === filters[key])

const matches = (id: string | null, wanted?: string) => !wanted || (id ?? nobody) === wanted

const soonDays = 7

function matchesLabel(labelIds: string[], wanted?: string) {
  if (!wanted) return true
  return wanted === nobody ? labelIds.length === 0 : labelIds.includes(wanted)
}

function matchesDue({ dueOn, status }: Issue, wanted?: string) {
  if (!wanted) return true
  if (!dueOn || wanted === nobody) return !dueOn && wanted === nobody
  const days = countDaysUntil(dueOn)
  return status !== 'done' && (wanted === 'late' ? days < 0 : days >= 0 && days <= soonDays)
}

const byPosition = (one: Issue, other: Issue) =>
  one.position - other.position || other.number - one.number

export function filterIssues(issues: Issue[], search: ViewSearch) {
  const { scope = 'all', holder, project, label, due } = search
  const shown = issues.filter((issue) => {
    const isInScope = scope === 'all' || (issue.status === 'backlog') === (scope === 'backlog')
    return (
      isInScope &&
      matches(issue.holderId, holder) &&
      matches(issue.projectId, project) &&
      matchesLabel(issue.labelIds, label) &&
      matchesDue(issue, due)
    )
  })
  return shown.sort(byPosition)
}
