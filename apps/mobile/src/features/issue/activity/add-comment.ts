// The comment shows at once. Its own id is below zero until the server has it.
import type { QueryClient } from '@tanstack/react-query'
import { type Client, type IssueDetail, type IssueEvent, readJson } from '@tracker/client'
import { sendLater } from '../../../shared/data/offline/send-later.ts'

export type NewComment = { issueId: string; text: string; key: string }

export const isSent = ({ id }: IssueEvent) => id > 0

export const createAddComment = (client: QueryClient, api: Client, userId: string) => ({
  ...sendLater(client),
  mutationKey: ['add-comment'],
  meta: { failed: "Your comment wasn't sent" },
  mutationFn: ({ issueId, ...json }: NewComment) =>
    readJson(api.issues[':issueId'].comments.$post({ param: { issueId }, json })),
  onMutate: async ({ issueId, text, key }: NewComment) => {
    await client.cancelQueries({ queryKey: ['issue'] })
    const comment: IssueEvent = {
      id: -Date.now(),
      kind: 'commented',
      actorId: userId,
      through: null,
      detail: { text, key },
      createdAt: new Date().toISOString(),
      reactions: [],
    }
    client.setQueriesData<IssueDetail>({ queryKey: ['issue'] }, (detail) =>
      detail?.issue.id === issueId ? { ...detail, events: [...detail.events, comment] } : detail,
    )
  },
  onSettled: () =>
    Promise.all([['issue'], ['moves']].map((queryKey) => client.invalidateQueries({ queryKey }))),
})
