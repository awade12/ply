import { findBlockers, type Issue } from '@tracker/client'
import { useChangeIssue } from '../data/use-change-issue.ts'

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
