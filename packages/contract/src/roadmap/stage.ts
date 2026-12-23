import type { IssueStatus } from '../issue.ts'

export type RoadmapStage = 'now' | 'next' | 'later' | 'shipped'

const stages: Record<IssueStatus, RoadmapStage> = {
  'in-progress': 'now',
  'in-review': 'now',
  todo: 'next',
  backlog: 'later',
  done: 'shipped',
}

export const maxShipped = 30

export const findStage = (status: IssueStatus) => stages[status]
