import { issueStatuses } from '@tracker/contract'
import { and, type Database, desc, eq, isNull, issue, sql, team } from '@tracker/database'
import { z } from 'zod'
import { selectIssues } from '../../../issue/read/select-issues.ts'
import type { Actor } from '../../actor.ts'
import { findByName, findPerson } from '../../place/find-by-name.ts'
import { chooseTeam, type Place, requireOpenCycle } from '../../place/load-place.ts'

const maxFound = 100
const name = z.string().trim().min(1).optional()

export const filterIssuesInput = z.object({
  team: name.describe('The short code of a team, like APP'),
  status: z.enum(issueStatuses).optional(),
  project: name.describe('The name of a project'),
  label: name.describe('The name of a label'),
  whoseMove: name.describe('The name of a person or agent, "me", or "no one"'),
  isOnRoadmap: z
    .boolean()
    .optional()
    .describe('Only what the roadmap shows, or what it leaves out'),
  inCurrentCycle: z.boolean().default(false).describe('Only the cycle the team is running now'),
})

function matchHolder(place: Place, agentId: string, wanted: string) {
  const word = wanted.toLowerCase()
  if (word === 'no one') return isNull(issue.holderId)
  return eq(issue.holderId, word === 'me' ? agentId : findPerson(place.people, wanted).id)
}

export function filterIssues(
  database: Database,
  actor: Actor,
  place: Place,
  filters: z.output<typeof filterIssuesInput>,
) {
  const { status, project, label, whoseMove, isOnRoadmap, inCurrentCycle } = filters
  const home = filters.team || inCurrentCycle ? chooseTeam(place, filters.team) : undefined
  const labelId = label && findByName(place.labels, 'label', label).id
  return selectIssues(
    database,
    actor.id,
    and(
      eq(team.organizationId, actor.organizationId),
      home && eq(issue.teamId, home.id),
      home && inCurrentCycle ? eq(issue.cycleId, requireOpenCycle(place, home.id).id) : undefined,
      status && eq(issue.status, status),
      isOnRoadmap === undefined ? undefined : eq(issue.isOnRoadmap, isOnRoadmap),
      project ? eq(issue.projectId, findByName(place.projects, 'project', project).id) : undefined,
      whoseMove ? matchHolder(place, actor.id, whoseMove) : undefined,
      labelId
        ? sql`exists (select 1 from issue_label where issue_label.issue_id = ${issue.id} and issue_label.label_id = ${labelId})`
        : undefined,
    ),
  )
    .orderBy(desc(issue.createdAt))
    .limit(maxFound)
}
