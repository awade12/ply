import { findStage, maxShipped, type RoadmapStage } from '@tracker/contract'
import type { Issue } from '../../issue/data/issue-queries.ts'

export const stageNames: Record<RoadmapStage, string> = {
  now: 'Now',
  next: 'Next',
  later: 'Later',
  shipped: 'Shipped',
}

const readMoment = ({ finishedAt }: Issue) => (finishedAt ? Date.parse(finishedAt) : 0)

export function arrangeRoadmap(issues: Issue[]) {
  const shown = issues
    .filter(({ isOnRoadmap }) => isOnRoadmap)
    .sort((one, other) => one.position - other.position || other.number - one.number)
  const pick = (stage: RoadmapStage) => shown.filter(({ status }) => findStage(status) === stage)
  return {
    count: shown.length,
    now: pick('now'),
    next: pick('next'),
    later: pick('later'),
    shipped: pick('shipped')
      .sort((one, other) => readMoment(other) - readMoment(one))
      .slice(0, maxShipped),
  }
}
