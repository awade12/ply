import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { controlSorting, createSendSort, freshSort } from '@tracker/client'
import { useState } from 'react'
import { unsortedQuery } from '../../shared/data/queries.ts'
import { useWork } from '../../shared/data/work.tsx'

export function useSorting(teamId: string) {
  const { api } = useWork()
  const client = useQueryClient()
  const { data: unsorted, error } = useQuery(unsortedQuery(api, teamId))
  const [progress, change] = useState(freshSort)
  const send = createSendSort({ client, api, teamId, change })
  const save = useMutation(send.save)
  const undo = useMutation(send.undo)
  const sorting = controlSorting({ unsorted: unsorted ?? [], progress, change, save, undo })
  const shownId = sorting.current?.id
  if (shownId && shownId !== progress.shownId) change({ ...progress, shownId })
  return { ...sorting, isLoaded: Boolean(unsorted), problem: unsorted ? undefined : error }
}
