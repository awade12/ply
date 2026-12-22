// Shows the change everywhere at once, then puts everything back if the server refuses it.
// Changes are sent one by one, and only the last one reloads, so quick clicks never undo each other.
import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { ChangeIssuesInput, PassIssueInput, UpdateIssueInput } from '@tracker/contract'
import { api, readJson } from '../../../shared/api/client.ts'
import type { Issue, IssueDetail } from './issue-queries.ts'

type Change = PassIssueInput | UpdateIssueInput

function sendChange(issueId: string, change: Change) {
  const route = api.issues[':issueId']
  const param = { issueId }
  return 'holderId' in change
    ? readJson(route.pass.$post({ param, json: change }))
    : readJson(route.$patch({ param, json: change }))
}

function applyChange(issue: Issue, change: Change): Issue {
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

function applyMany(issue: Issue, change: ChangeIssuesInput['change']) {
  if ('holderId' in change) {
    const isSame = issue.holderId === change.holderId && !change.nextStep
    return isSame ? issue : applyChange(issue, change)
  }
  const { addLabelIds = [], removeLabelIds = [], ...fields } = change
  const kept = issue.labelIds.filter((id) => !removeLabelIds.includes(id))
  return applyChange(issue, { ...fields, labelIds: [...new Set([...kept, ...addLabelIds])] })
}

type IssueMutation<Input> = {
  send: (input: Input) => Promise<unknown>
  apply: (issue: Issue, input: Input) => Issue
}

function useIssueMutation<Input>({ send, apply }: IssueMutation<Input>) {
  const client = useQueryClient()
  const listKey = ['issues']
  const detailKey = ['issue']
  const mutationKey = ['change-issue']

  return useMutation({
    mutationKey,
    scope: { id: 'change-issue' },
    mutationFn: send,
    onMutate: async (input) => {
      const keys = [listKey, detailKey]
      await Promise.all(keys.map((queryKey) => client.cancelQueries({ queryKey })))
      const before = keys.flatMap((queryKey) => client.getQueriesData({ queryKey }))
      const update = (issue: Issue) => apply(issue, input)
      client.setQueriesData<Issue[]>({ queryKey: listKey }, (issues) => issues?.map(update))
      client.setQueriesData<IssueDetail>(
        { queryKey: detailKey },
        (detail) =>
          detail && {
            ...detail,
            issue: update(detail.issue),
            subIssues: detail.subIssues.map(update),
            waiters: detail.waiters.map(update),
          },
      )
      return { before }
    },
    onError: (_error, _change, saved) => {
      for (const [queryKey, data] of saved?.before ?? []) client.setQueryData(queryKey, data)
    },
    onSettled: async () => {
      if (client.isMutating({ mutationKey }) > 1) return
      await Promise.all(
        [listKey, detailKey, ['moves'], ['projects']].map((queryKey) =>
          client.invalidateQueries({ queryKey }),
        ),
      )
    },
  })
}

export const useChangeIssue = () =>
  useIssueMutation({
    send: ({ issueId, change }: { issueId: string; change: Change }) => sendChange(issueId, change),
    apply: (issue, { issueId, change }) =>
      issue.id === issueId ? applyChange(issue, change) : issue,
  })

export const useChangeIssues = () =>
  useIssueMutation({
    send: (json: ChangeIssuesInput) => readJson(api.issues.change.$post({ json })),
    apply: (issue, { issueIds, change }) =>
      issueIds.includes(issue.id) ? applyMany(issue, change) : issue,
  })
