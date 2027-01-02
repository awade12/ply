// Shows the change everywhere at once, then puts everything back if the server refuses it.
// Changes are sent one by one, and only the last one reloads, so quick clicks never undo each other.
import type { QueryClient, QueryKey } from '@tanstack/query-core'
import type { Client } from '../api/client.ts'
import { readJson } from '../api/read-json.ts'
import type { Issue, IssueDetail } from '../api/work.ts'
import { applyChange, type IssueChange } from './apply-change.ts'

type Saved = { before: [QueryKey, unknown][] }

function sendChange(api: Client, issueId: string, change: IssueChange) {
  const route = api.issues[':issueId']
  const param = { issueId }
  return 'holderId' in change
    ? readJson(route.pass.$post({ param, json: change }))
    : readJson(route.$patch({ param, json: change }))
}

type IssueMutation<Input> = {
  send: (input: Input) => Promise<unknown>
  apply: (issue: Issue, input: Input) => Issue
}

export function createIssueMutation<Input>(
  client: QueryClient,
  { send, apply }: IssueMutation<Input>,
) {
  const listKey = ['issues']
  const detailKey = ['issue']
  const mutationKey = ['change-issue']

  return {
    mutationKey,
    scope: { id: 'change-issue' },
    mutationFn: send,
    onMutate: async (input: Input) => {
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
    onError: (_error: Error, _change: Input, saved?: Saved) => {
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
  }
}

export const createChangeIssue = (client: QueryClient, api: Client) =>
  createIssueMutation(client, {
    send: ({ issueId, change }: { issueId: string; change: IssueChange }) =>
      sendChange(api, issueId, change),
    apply: (issue, { issueId, change }) =>
      issue.id === issueId ? applyChange(issue, change) : issue,
  })
