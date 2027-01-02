// The next issue shows right away while the answer is saved. The one on screen stays put when the list reloads,
// so an answer never lands on a different issue than the one you're reading.
import type { QueryClient } from '@tanstack/query-core'
import type { SortChoice } from '@tracker/contract'
import type { Client } from '../api/client.ts'
import { readJson } from '../api/read-json.ts'
import type { UnsortedIssue } from '../api/work.ts'

export type SortedIssue = { issue: UnsortedIssue; choice: SortChoice; savedAt?: string }
export type SortProgress = { sorted: SortedIssue[]; skippedIds: string[]; shownId?: string }

type ChangeProgress = (update: (progress: SortProgress) => SortProgress) => void

export const freshSort: SortProgress = { sorted: [], skippedIds: [] }

const forget = (progress: SortProgress, issueId: string) => ({
  ...progress,
  sorted: progress.sorted.filter(({ issue }) => issue.id !== issueId),
})

type SendSort = { client: QueryClient; api: Client; teamId: string; change: ChangeProgress }

export function createSendSort({ client, api, teamId, change }: SendSort) {
  const queryKey = ['unsorted', teamId]
  const scope = { id: 'sort' }
  const route = api.issues[':issueId']
  const save = {
    scope,
    mutationFn: ({ issue, choice }: SortedIssue) =>
      readJson(route.sort.$post({ param: { issueId: issue.id }, json: choice })),
    onSuccess: ({ savedAt }: { savedAt: string }, { issue }: SortedIssue) =>
      change((progress) => ({
        ...progress,
        sorted: progress.sorted.map((each) =>
          each.issue.id === issue.id ? { ...each, savedAt } : each,
        ),
      })),
    onError: async (_error: Error, { issue }: SortedIssue) => {
      await client.invalidateQueries({ queryKey })
      change((progress) => forget(progress, issue.id))
    },
  }
  const undo = {
    scope,
    mutationFn: ({ issue, savedAt = '' }: SortedIssue) =>
      readJson(
        route.unsort.$post({
          param: { issueId: issue.id },
          json: { savedAt, status: issue.status, sortedAt: issue.sortedAt },
        }),
      ),
    onSuccess: async (_saved: unknown, { issue }: SortedIssue) => {
      await client.cancelQueries({ queryKey })
      client.setQueryData<UnsortedIssue[]>(queryKey, (all = []) =>
        all.some(({ id }) => id === issue.id) ? all : [issue, ...all],
      )
      change((progress) => ({ ...forget(progress, issue.id), shownId: issue.id }))
      await client.invalidateQueries({ queryKey })
    },
  }
  return { save, undo }
}

function findQueue(unsorted: UnsortedIssue[], { sorted, skippedIds, shownId }: SortProgress) {
  const open = unsorted.filter(({ id }) => !sorted.some(({ issue }) => issue.id === id))
  const skipped = skippedIds.flatMap((id) => open.filter((issue) => issue.id === id))
  const queue = [...open.filter(({ id }) => !skippedIds.includes(id)), ...skipped]
  const current = queue.find(({ id }) => id === shownId) ?? queue[0]
  return { queue, current, next: queue.find((issue) => issue !== current) }
}

type Sender = {
  mutate: (sorted: SortedIssue) => void
  reset: () => void
  isPending: boolean
  error: Error | null
}

type Sorting = {
  unsorted: UnsortedIssue[]
  progress: SortProgress
  change: ChangeProgress
  save: Sender
  undo: Sender
}

export function controlSorting({ unsorted, progress, change, save, undo }: Sorting) {
  const { queue, current, next } = findQueue(unsorted, progress)
  const last = progress.sorted.at(-1)
  return {
    current,
    next,
    sorted: progress.sorted,
    left: queue.length,
    hasSuggestions: queue.some(({ suggestion }) => suggestion),
    canUndo: Boolean(last?.savedAt) && !undo.isPending,
    error: save.error ?? undo.error,
    answer: (issue: UnsortedIssue, choice: SortChoice) => {
      if (issue.id !== current?.id) return
      undo.reset()
      change((before) => ({
        ...before,
        sorted: [...before.sorted, { issue, choice }],
        shownId: next?.id,
      }))
      save.mutate({ issue, choice })
    },
    skip: () => {
      if (!current || !next) return
      change((before) => ({
        ...before,
        skippedIds: [...before.skippedIds.filter((id) => id !== current.id), current.id],
        shownId: next.id,
      }))
    },
    undo: () => {
      if (!last?.savedAt || undo.isPending) return
      save.reset()
      undo.mutate(last)
    },
  }
}
