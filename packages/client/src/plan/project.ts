import type { IssueStatus, ProjectStatus } from '@tracker/contract'
import type { Issue, Person } from '../api/work.ts'

export const projectStatusLabels: Record<ProjectStatus, string> = {
  planned: 'Planned',
  'in-progress': 'In Progress',
  done: 'Done',
}

export const findStatusMark = (status: ProjectStatus): IssueStatus =>
  status === 'planned' ? 'todo' : status

export function countHeld(issues: Issue[], people: Person[]) {
  const open = issues.filter(({ status }) => status !== 'done')
  return [...people, undefined]
    .map((person) => ({
      person,
      count: open.filter(({ holderId }) => holderId === (person?.id ?? null)).length,
    }))
    .filter(({ count }) => count > 0)
}
