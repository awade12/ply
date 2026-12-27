// Makes an issue out of every picked note. What was made before something failed is kept.
import type { ExcalidrawElement } from '@excalidraw/excalidraw/element/types'
import type { ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { deleteIssue, reloadAfterDeleting } from '../../deleted/deleted-queries.ts'
import { createIssue, issuesQuery } from '../../issue/data/issue-queries.ts'
import type { Team } from '../../team/workspace-queries.ts'
import { listPickedNotes, turnIntoCards, turnIntoNotes } from './cards.ts'

const shownMilliseconds = 8000

export type Made = { issueIds: string[]; notes: ExcalidrawElement[]; team: Team }

export function useNoteIssues(
  api: ExcalidrawImperativeAPI | null,
  onProblem: (message: string) => void,
) {
  const client = useQueryClient()
  const [made, setMade] = useState<Made>()

  async function showCards(canvas: ExcalidrawImperativeAPI, team: Team, ids: Map<string, string>) {
    await client.invalidateQueries({ queryKey: ['issues'] })
    await client.prefetchQuery({ ...issuesQuery(team.id), staleTime: 0 })
    setMade({ issueIds: [...ids.values()], notes: turnIntoCards(canvas, ids), team })
  }

  const make = useMutation({
    mutationFn: async (team: Team) => {
      if (!api) return
      const issueIds = new Map<string, string>()
      try {
        for (const { id, ...words } of listPickedNotes(api)) {
          issueIds.set(id, (await createIssue(team.id, words)).id)
        }
      } finally {
        if (issueIds.size > 0) await showCards(api, team, issueIds)
      }
    },
    onError: ({ message }) => onProblem(message),
  })

  const undo = useMutation({
    mutationFn: async ({ issueIds, notes }: Made) => {
      await Promise.all(issueIds.map(deleteIssue))
      if (api) turnIntoNotes(api, notes)
    },
    onSuccess: () => {
      setMade(undefined)
      return reloadAfterDeleting(client)
    },
    onError: ({ message }) => onProblem(message),
  })

  useEffect(() => {
    if (!made || undo.isPending) return
    const timer = setTimeout(() => setMade(undefined), shownMilliseconds)
    return () => clearTimeout(timer)
  }, [made, undo.isPending])

  return {
    made,
    isMaking: make.isPending,
    isUndoing: undo.isPending,
    make: (team: Team) => {
      if (!make.isPending) make.mutate(team)
    },
    undo: () => {
      if (made && !undo.isPending) undo.mutate(made)
    },
  }
}
