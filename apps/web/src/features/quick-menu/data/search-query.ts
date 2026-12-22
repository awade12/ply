import { keepPreviousData, queryOptions, useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { api, readJson } from '../../../shared/api/client.ts'

const settleMilliseconds = 90

const loadResults = (organizationId: string, words: string) =>
  readJson(
    api.workspaces[':organizationId'].search.$get({ param: { organizationId }, query: { words } }),
  )

export type FoundDocument = Awaited<ReturnType<typeof loadResults>>['documents'][number]

const searchQuery = (organizationId: string, words: string) =>
  queryOptions({
    queryKey: ['search', organizationId, words],
    queryFn: () => loadResults(organizationId, words),
    placeholderData: keepPreviousData,
    enabled: words !== '',
    staleTime: 0,
  })

export function useSearch(organizationId: string, words: string) {
  const [settled, setSettled] = useState(words)
  useEffect(() => {
    const timer = setTimeout(() => setSettled(words), settleMilliseconds)
    return () => clearTimeout(timer)
  }, [words])

  const { data, error, isPending, isPlaceholderData } = useQuery(
    searchQuery(organizationId, settled),
  )
  const isBusy = words !== '' && !error && (settled !== words || isPending || isPlaceholderData)
  return { found: words ? data : undefined, error, isBusy }
}

export const waitingCountsQuery = (organizationId: string) =>
  queryOptions({
    queryKey: ['moves', organizationId, 'counts'],
    queryFn: () =>
      readJson(api.moves[':organizationId'].counts.$get({ param: { organizationId } })),
    staleTime: 0,
  })
