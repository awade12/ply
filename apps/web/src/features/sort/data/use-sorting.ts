// The next issue shows right away while the answer is saved. The one on screen stays put when the list reloads,
// so a key press never answers a different issue than the one you're reading.
import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import type { SortChoice } from '@tracker/contract'
import { useState } from 'react'
import { sendSort, sendUndo, type UnsortedIssue, unsortedQuery } from './sort-queries.ts'

export type SortedIssue = { issue: UnsortedIssue; choice: SortChoice; savedAt?: string }

export function useSorting(teamId: string) {
  const client = useQueryClient()
  const { queryKey } = unsortedQuery(teamId)
  const { data: unsorted } = useSuspenseQuery(unsortedQuery(teamId))
  const [sorted, setSorted] = useState<SortedIssue[]>([])
  const [skippedIds, setSkippedIds] = useState<string[]>([])
  const [shownId, setShownId] = useState<string>()

  const open = unsorted.filter(({ id }) => !sorted.some(({ issue }) => issue.id === id))
  const skipped = skippedIds.flatMap((id) => open.filter((issue) => issue.id === id))
  const queue = [...open.filter(({ id }) => !skippedIds.includes(id)), ...skipped]
  const current = queue.find(({ id }) => id === shownId) ?? queue[0]
  const next = queue.find((issue) => issue !== current)
  if (current && current.id !== shownId) setShownId(current.id)

  const forget = (issueId: string) =>
    setSorted((all) => all.filter(({ issue }) => issue.id !== issueId))

  const save = useMutation({
    scope: { id: 'sort' },
    mutationFn: ({ issue, choice }: SortedIssue) => sendSort(issue.id, choice),
    onSuccess: ({ savedAt }, { issue }) =>
      setSorted((all) =>
        all.map((each) => (each.issue.id === issue.id ? { ...each, savedAt } : each)),
      ),
    onError: async (_error, { issue }) => {
      await client.invalidateQueries({ queryKey })
      forget(issue.id)
    },
  })

  const last = sorted.at(-1)
  const undo = useMutation({
    scope: { id: 'sort' },
    mutationFn: ({ issue, savedAt = '' }: SortedIssue) =>
      sendUndo(issue.id, { savedAt, status: issue.status, sortedAt: issue.sortedAt }),
    onSuccess: async (_saved, { issue }) => {
      await client.cancelQueries({ queryKey })
      client.setQueryData(queryKey, (all = []) =>
        all.some(({ id }) => id === issue.id) ? all : [issue, ...all],
      )
      forget(issue.id)
      setShownId(issue.id)
      await client.invalidateQueries({ queryKey })
    },
  })

  return {
    current,
    next,
    sorted,
    left: queue.length,
    hasSuggestions: queue.some(({ suggestion }) => suggestion),
    canUndo: Boolean(last?.savedAt) && !undo.isPending,
    error: save.error ?? undo.error,
    answer: (issue: UnsortedIssue, choice: SortChoice) => {
      if (issue.id !== current?.id) return
      undo.reset()
      setSorted((all) => [...all, { issue, choice }])
      setShownId(next?.id)
      save.mutate({ issue, choice })
    },
    skip: () => {
      if (!current || !next) return
      setSkippedIds((ids) => [...ids.filter((id) => id !== current.id), current.id])
      setShownId(next.id)
    },
    undo: () => {
      if (!last?.savedAt || undo.isPending) return
      save.reset()
      undo.mutate(last)
    },
  }
}
