import { keepPreviousData, queryOptions, useQuery } from '@tanstack/react-query'
import { readJson } from '@tracker/client'
import type { SearchPlace } from '@tracker/contract'
import { useEffect, useState } from 'react'
import { api } from '../../../shared/api/client.ts'

const settleMilliseconds = 90

const loadResults = (organizationId: string, words: string, place: SearchPlace) =>
  readJson(
    api.workspaces[':organizationId'].search.$get({
      param: { organizationId },
      query: { words, place },
    }),
  )

export type FoundDocument = Awaited<ReturnType<typeof loadResults>>['documents'][number]

const searchQuery = (organizationId: string, words: string, place: SearchPlace) =>
  queryOptions({
    queryKey: ['search', organizationId, words, place],
    queryFn: () => loadResults(organizationId, words, place),
    placeholderData: keepPreviousData,
    enabled: words !== '',
    staleTime: 0,
  })

export function useSearch(
  organizationId: string,
  words: string,
  place: SearchPlace = 'everywhere',
) {
  const [settled, setSettled] = useState(words)
  useEffect(() => {
    const timer = setTimeout(() => setSettled(words), settleMilliseconds)
    return () => clearTimeout(timer)
  }, [words])

  const { data, error, isPending, isPlaceholderData } = useQuery(
    searchQuery(organizationId, settled, place),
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
