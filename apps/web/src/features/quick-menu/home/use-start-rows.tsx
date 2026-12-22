import { useQueries, useQuery } from '@tanstack/react-query'
import { countDaysUntil } from '../../../shared/date/days.ts'
import { documentsQuery } from '../../document/documents-query.ts'
import { countDays, describeDays } from '../../issue/data/describe-holder.ts'
import { type Issue, issueQuery } from '../../issue/data/issue-queries.ts'
import { describeDue } from '../../issue/due/describe-due.ts'
import { movesQuery } from '../../move/moves-query.ts'
import { useProjects } from '../../project/project-tag.tsx'
import { isSamePlace, readRecentPlaces, useCurrentPlace } from '../data/recent-places.ts'
import { useGoTo } from '../data/use-go-to.ts'
import type { Menu } from '../menu-context.ts'
import { buildDocumentRow, buildIssueRow, buildProjectRow } from './build-rows.tsx'

const maxMoves = 3
const maxRecent = 4

function describeUrgency({ dueOn, heldSince }: Issue) {
  const days = dueOn ? countDaysUntil(dueOn) : 1
  if (dueOn && days < 0) return <span className="text-urgent">{describeDue(dueOn)}</span>
  if (days === 0) return <span className="text-ink">Due today</span>
  const waited = heldSince ? countDays(heldSince) : 0
  return waited < 1 ? 'Since today' : `Waiting ${describeDays(waited)}`
}

const rankDue = ({ dueOn }: Issue) => (dueOn ? Math.min(countDaysUntil(dueOn), 1) : 1)

export function useStartRows(menu: Menu) {
  const { context } = menu
  const tools = { menu, goTo: useGoTo(menu), words: '' }
  const current = useCurrentPlace(context)
  const places = readRecentPlaces(context)
    .filter((place) => !isSamePlace(place, current))
    .slice(0, maxRecent)
  const { data: moves } = useQuery(movesQuery(context.workspace.id))
  const projects = useProjects(context.workspace)
  const issues = useQueries({
    queries: places
      .filter((place) => place.kind === 'issue')
      .map(({ teamId, number }) => ({ ...issueQuery(teamId, number), retry: false })),
    combine: (results) => results.flatMap(({ data }) => data?.issue ?? []),
  })
  const projectIds = places.flatMap((place) => (place.kind === 'document' ? [place.projectId] : []))
  const documents = useQueries({
    queries: [...new Set(projectIds)].map((id) => ({
      ...documentsQuery({ organizationId: context.workspace.id, projectId: id }),
      retry: false,
    })),
    combine: (results) => results.flatMap(({ data }) => data ?? []),
  })

  const moveRows = (moves?.yours ?? [])
    .toSorted((one, other) => rankDue(one.issue) - rankDue(other.issue))
    .slice(0, maxMoves)
    .map(({ issue }) => buildIssueRow(issue, tools, describeUrgency(issue)))

  const recentRows = places.flatMap((place) => {
    if (place.kind === 'issue') {
      const issue = issues.find(
        ({ teamId, number }) => teamId === place.teamId && String(number) === place.number,
      )
      return issue && moveRows.every(({ id }) => id !== issue.id) ? buildIssueRow(issue, tools) : []
    }
    const project = projects.find(({ id }) => id === place.projectId)
    if (place.kind === 'project') return project ? buildProjectRow(project, tools) : []
    if (place.projectId && !project) return []
    const document = documents.find(({ id }) => id === place.documentId)
    return document ? buildDocumentRow(document, project, tools) : []
  })

  return { moveRows, recentRows, moveCount: moves?.yours.length ?? 0 }
}
