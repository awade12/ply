// Finished issues stay saved as something this waits on, so it waits again if one is reopened.
import type { Issue } from '../api/work.ts'

export const findBlockers = ({ waitsOn }: Issue) =>
  waitsOn.filter(({ status }) => status !== 'done')

export const isWaiting = (issue: Issue) => issue.status !== 'done' && findBlockers(issue).length > 0

export function describeBlockers(issue: Issue) {
  const [first, ...rest] = findBlockers(issue)
  if (!first) return 'Nothing'
  return rest.length > 0 ? `${first.title} and ${rest.length} more` : first.title
}
