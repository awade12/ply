// Statuses and people from Linear, each with a first guess that the person importing can change.
import { useSuspenseQuery } from '@tanstack/react-query'
import { guessStatus, type IssueStatus, type LinearIssue } from '@tracker/contract'
import { useState } from 'react'
import { membersQuery } from '../../../settings/settings-queries.ts'

function countNames(names: string[]) {
  const counts = new Map<string, number>()
  for (const name of names) if (name) counts.set(name, (counts.get(name) ?? 0) + 1)
  return [...counts].map(([name, count]) => ({ name, count }))
}

export function useMatches(source: LinearIssue[], organizationId: string) {
  const { data: members } = useSuspenseQuery(membersQuery(organizationId))
  const [statuses, setStatuses] = useState<Record<string, IssueStatus | null>>({})
  const [people, setPeople] = useState<Record<string, string | null>>({})

  const groups = Map.groupBy(source, ({ statusName }) => statusName)
  const guessed = new Map([...groups].map(([name, issues]) => [name, guessStatus(name, issues)]))

  const readStatus = (name: string) => {
    const chosen = statuses[name]
    return chosen === undefined ? (guessed.get(name) ?? null) : chosen
  }

  const readPerson = (person: string) => {
    const chosen = people[person]
    if (chosen !== undefined) return chosen
    const wanted = person.toLowerCase()
    const found = members.find(
      ({ email, name }) => email.toLowerCase() === wanted || name.toLowerCase() === wanted,
    )
    return found?.id ?? null
  }

  return {
    statusNames: countNames(source.map(({ statusName }) => statusName)),
    personNames: countNames(source.map(({ assignee }) => assignee)),
    readStatus,
    readPerson,
    matchStatus: (name: string, status: IssueStatus | null) =>
      setStatuses({ ...statuses, [name]: status }),
    matchPerson: (name: string, personId: string | null) =>
      setPeople({ ...people, [name]: personId }),
  }
}
