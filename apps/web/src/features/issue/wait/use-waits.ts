// Finished issues stay saved as something this waits on, so it waits again if one is reopened.
import type { Issue } from '../data/issue-queries.ts'
import { useChangeIssue } from '../data/use-change-issue.ts'

export const findBlockers = ({ waitsOn }: Issue) =>
  waitsOn.filter(({ status }) => status !== 'done')

export const isWaiting = (issue: Issue) => issue.status !== 'done' && findBlockers(issue).length > 0

export function describeBlockers(issue: Issue) {
  const [first, ...rest] = findBlockers(issue)
  if (!first) return 'Nothing'
  return rest.length > 0 ? `${first.title} and ${rest.length} more` : first.title
}

export function useWaits(issue: Issue) {
  const change = useChangeIssue()
  const waitsOnIds = issue.waitsOn.map(({ id }) => id)
  const save = (ids: string[]) => change.mutate({ issueId: issue.id, change: { waitsOnIds: ids } })
  return {
    error: change.error,
    canWaitOn: ({ id, status, waitsOn }: Issue) =>
      id !== issue.id &&
      status !== 'done' &&
      !waitsOnIds.includes(id) &&
      !waitsOn.some((blocker) => blocker.id === issue.id),
    waitOn: ({ id }: Issue) => save([...waitsOnIds, id]),
    stopRows: findBlockers(issue)
      .filter(({ isHidden }) => !isHidden)
      .map(({ id, title }) => ({
        id,
        title: `Stop waiting on ${title}`,
        act: () => save(waitsOnIds.filter((other) => other !== id)),
      })),
  }
}
