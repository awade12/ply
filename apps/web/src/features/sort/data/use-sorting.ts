import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { controlSorting, createSendSort, freshSort } from '@tracker/client'
import { useState } from 'react'
import { api } from '../../../shared/api/client.ts'
import { unsortedQuery } from './sort-queries.ts'

export function useSorting(teamId: string) {
  const client = useQueryClient()
  const { data: unsorted } = useSuspenseQuery(unsortedQuery(teamId))
  const [progress, change] = useState(freshSort)
  const send = createSendSort({ client, api, teamId, change })
  const save = useMutation(send.save)
  const undo = useMutation(send.undo)
  const sorting = controlSorting({ unsorted, progress, change, save, undo })
  const shownId = sorting.current?.id
  if (shownId && shownId !== progress.shownId) change({ ...progress, shownId })
  return sorting
}
