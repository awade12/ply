// A change also shows on Your move at once, because without a connection nothing else would bring it there.
// A waiting change that a newer one replaces completely is never sent.
import { type QueryClient, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  applyChange,
  type Client,
  createChangeIssue,
  type IssueChange,
  type Move,
  type Moves,
} from '@tracker/client'
import { listWaiting, sendLater } from './offline/send-later.ts'
import { useWork } from './work.tsx'

type Input = { issueId: string; change: IssueChange }

function changeMoves(moves: Moves, { issueId, change }: Input, userId: string): Moves {
  const all = [...moves.yours, ...moves.notYet, ...moves.waiting]
  const move = all.find(({ issue }) => issue.id === issueId)
  if (!move) return moves
  const issue = applyChange(move.issue, change)
  const isOpen = issue.status !== 'done'
  const update = (list: Move[], isHere: boolean) =>
    list.flatMap((one) => (one.issue.id !== issueId ? one : isHere ? { ...one, issue } : []))
  const isYours = isOpen && issue.holderId === userId
  const isWaiting = isOpen && issue.holderId !== null && !isYours
  const waiting = update(moves.waiting, isWaiting)
  const isPassed = isWaiting && !waiting.some((one) => one.issue.id === issueId)
  return {
    ...moves,
    yours: update(moves.yours, isYours),
    notYet: update(moves.notYet, isYours),
    waiting: isPassed ? [...waiting, { ...move, issue }] : waiting,
  }
}

function dropReplaced(client: QueryClient, input: Input) {
  for (const mutation of listWaiting(client)) {
    const { isPaused, variables } = mutation.state
    if (!isPaused || mutation.options.mutationKey?.[0] !== 'change-issue') continue
    const { issueId, change } = variables as Input
    const isReplaced = Object.keys(change).every((field) => field in input.change)
    if (variables !== input && issueId === input.issueId && isReplaced) {
      client.getMutationCache().remove(mutation)
    }
  }
}

export function createSendChange(client: QueryClient, api: Client, userId: string) {
  const shared = createChangeIssue(client, api)
  return {
    ...shared,
    ...sendLater(client),
    onMutate: (input: Input) => {
      dropReplaced(client, input)
      client.setQueriesData<Moves>(
        { queryKey: ['moves'] },
        (moves) => moves && changeMoves(moves, input, userId),
      )
      return shared.onMutate(input)
    },
  }
}

export function useChangeIssue() {
  const { api, userId } = useWork()
  return useMutation(createSendChange(useQueryClient(), api, userId))
}
