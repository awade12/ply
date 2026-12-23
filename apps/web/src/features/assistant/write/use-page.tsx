// What the person has open, in words for Claude and with a mark for the person.
import { useQuery } from '@tanstack/react-query'
import { useParams } from '@tanstack/react-router'
import { Icon } from '../../../shared/ui/icon.tsx'
import { documentQuery } from '../../document/documents-query.ts'
import type { IssueContext } from '../../issue/data/issue-context.ts'
import { PageMark } from '../../notes/look/page-mark.tsx'
import { ProjectMark, useProjects } from '../../project/project-tag.tsx'
import { useCurrentPlace } from '../../quick-menu/data/recent-places.ts'

export function usePage(context: IssueContext) {
  const { workspace } = context
  const place = useCurrentPlace(context)
  const { team: code } = useParams({ strict: false })
  const projects = useProjects(workspace)
  const documentId = place?.kind === 'document' ? place.documentId : ''
  const { data: page } = useQuery({ ...documentQuery(documentId), enabled: Boolean(documentId) })
  const team = workspace.teams.find((candidate) => candidate.code === code)

  if (place?.kind === 'issue') {
    const name = `${team?.code}-${place.number}`
    return { name, mark: <Icon name="issues" />, words: `the issue ${name}` }
  }
  if (place?.kind === 'document' && page) {
    const name = page.title || 'Untitled'
    const kind = place.projectId ? 'project doc' : 'note'
    const words = `the ${kind} “${name}”, whose id is ${page.id}`
    return { name, mark: <PageMark page={page} />, words }
  }
  if (place?.kind === 'project') {
    const project = projects.find(({ id }) => id === place.projectId)
    if (!project) return undefined
    const { name, color } = project
    return { name, mark: <ProjectMark color={color} />, words: `the project “${name}”` }
  }
  if (!team) return undefined
  const words = `the issues of the team ${team.name}, whose code is ${team.code}`
  return { name: team.name, mark: <Icon name="list" />, words }
}
