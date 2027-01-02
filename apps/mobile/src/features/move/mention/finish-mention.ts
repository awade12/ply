import type { QueryClient } from '@tanstack/react-query'
import { type Client, type Moves, readJson } from '@tracker/client'
import { sendLater } from '../../../shared/data/offline/send-later.ts'

export const createFinishMention = (client: QueryClient, api: Client) => ({
  ...sendLater(client),
  mutationKey: ['finish-mention'],
  mutationFn: (commentId: number) =>
    readJson(api.comments[':commentId'].done.$post({ param: { commentId: String(commentId) } })),
  onMutate: (commentId: number) => {
    client.setQueriesData<Moves>(
      { queryKey: ['moves'] },
      (moves) =>
        moves && {
          ...moves,
          mentions: moves.mentions.filter((one) => one.commentId !== commentId),
        },
    )
  },
  onSettled: () => client.invalidateQueries({ queryKey: ['moves'] }),
})
