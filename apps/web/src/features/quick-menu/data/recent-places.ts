// Only ids are kept in the browser. Names are loaded again, so they are never out of date.
import { useParams, useSearch } from '@tanstack/react-router'
import { useEffect } from 'react'
import { z } from 'zod'
import type { IssueContext } from '../../issue/data/issue-context.ts'

const maxKept = 6

const placeSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('issue'), teamId: z.string(), number: z.string() }),
  z.object({ kind: z.literal('project'), projectId: z.string() }),
  z.object({
    kind: z.literal('document'),
    projectId: z.string().nullable(),
    documentId: z.string(),
  }),
])

export type Place = z.infer<typeof placeSchema>

const findKey = ({ workspace, userId }: IssueContext) => `recent-places:${userId}:${workspace.id}`

export const isSamePlace = (one: Place, other?: Place) =>
  JSON.stringify(one) === JSON.stringify(other)

export function readRecentPlaces(context: IssueContext) {
  try {
    const saved = JSON.parse(localStorage.getItem(findKey(context)) ?? '[]')
    return z.array(placeSchema).catch([]).parse(saved)
  } catch {
    return []
  }
}

function keepPlace(context: IssueContext, place: Place) {
  const others = readRecentPlaces(context).filter((other) => !isSamePlace(other, place))
  const kept = [place, ...others].slice(0, maxKept)
  try {
    localStorage.setItem(findKey(context), JSON.stringify(kept))
  } catch {
    return
  }
}

export function useCurrentPlace({ workspace }: IssueContext): Place | undefined {
  const { team: code, number, project: projectId } = useParams({ strict: false })
  const { doc: documentId } = useSearch({ strict: false })
  const team = workspace.teams.find((candidate) => candidate.code === code)
  if (team && number) return { kind: 'issue', teamId: team.id, number }
  if (documentId) return { kind: 'document', projectId: projectId ?? null, documentId }
  if (projectId) return { kind: 'project', projectId }
}

export function useKeepPlace(context: IssueContext) {
  const place = useCurrentPlace(context)
  useEffect(() => {
    if (place) keepPlace(context, place)
  })
}
