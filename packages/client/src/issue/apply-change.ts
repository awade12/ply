import type { ChangeIssuesInput, PassIssueInput, UpdateIssueInput } from '@tracker/contract'
import type { Issue } from '../api/work.ts'

export type IssueChange = PassIssueInput | UpdateIssueInput

export function applyChange(issue: Issue, change: IssueChange): Issue {
  if (!('holderId' in change)) {
    const isDone = (change.status ?? issue.status) === 'done'
    const finishedAt = isDone ? (issue.finishedAt ?? new Date().toISOString()) : null
    const waitsOn = issue.waitsOn.filter(({ id }) => change.waitsOnIds?.includes(id) ?? true)
    return { ...issue, ...change, waitsOn, finishedAt }
  }
  return {
    ...issue,
    holderId: change.holderId,
    nextStep: change.nextStep || null,
    heldSince: change.holderId ? new Date().toISOString() : null,
  }
}

export function applyMany(issue: Issue, change: ChangeIssuesInput['change']) {
  if ('holderId' in change) {
    const isSame = issue.holderId === change.holderId && !change.nextStep
    return isSame ? issue : applyChange(issue, change)
  }
  const { addLabelIds = [], removeLabelIds = [], ...fields } = change
  const kept = issue.labelIds.filter((id) => !removeLabelIds.includes(id))
  return applyChange(issue, { ...fields, labelIds: [...new Set([...kept, ...addLabelIds])] })
}
