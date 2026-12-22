// New issues wait in the backlog with no one's move, unless the agent plans them or gives them to a person.
import { createIssueInput } from '@tracker/contract'
import type { Database } from '@tracker/database'
import { z } from 'zod'
import { createIssue } from '../../issue/change/create-issue.ts'
import type { Actor } from '../actor.ts'
import { findByName, findPerson, refuse } from '../place/find-by-name.ts'
import { findIssueIds } from '../place/find-issue.ts'
import { chooseTeam, chooseTemplate, type Place, requireOpenCycle } from '../place/load-place.ts'
import { takeTurn } from './take-turn.ts'

const { title, description, priority, dueOn, nextStep } = createIssueInput.shape
const name = z.string().trim().min(1)

export const startIssueInput = z.object({
  title,
  description: description.describe('What is wrong or wanted, and how to tell when it is done'),
  priority,
  dueOn: dueOn.describe('A day like 2026-12-31'),
  labels: z.array(name).max(20).default([]).describe('Names of labels that already exist'),
  project: name.optional().describe('The name of a project. A sub-issue uses its parent’s project'),
  inCurrentCycle: z.boolean().default(false).describe('Adds it to the cycle running now'),
  team: name.optional().describe('The short code of a team, like APP. Needed if there are several'),
  parent: name.optional().describe('Makes this a sub-issue of an issue, like APP-12'),
  template: name
    .optional()
    .describe('The name of a template to start from. It fills in what you leave out'),
  waitingOn: z
    .array(name)
    .max(20)
    .default([])
    .describe('Issues that have to be done before this one can start, like APP-12'),
  giveTo: name.optional().describe('The name of a person. Only when you were asked to give it out'),
  nextStep: nextStep.describe('With giveTo: what that person needs to do'),
})

export async function startIssue(
  database: Database,
  actor: Actor,
  place: Place,
  input: z.output<typeof startIssueInput>,
) {
  const { labels, project, inCurrentCycle, team, parent, template: wanted, ...others } = input
  const { waitingOn, giveTo, nextStep: note, ...rest } = others
  const waitsOnIds = await findIssueIds(database, actor.organizationId, waitingOn)
  const people = place.people.filter(({ agentId }) => !agentId)
  const holder = giveTo ? findPerson(people, giveTo) : undefined
  if (parent && wanted) throw refuse('A sub-issue can’t start from a template')
  const template = wanted ? chooseTemplate(place, wanted, team).issue : undefined
  const holderId = holder?.id ?? template?.holderId ?? null
  const labelIds = labels.map((label) => findByName(place.labels, 'label', label).id)
  const describeFields = (teamId: string) => ({
    ...rest,
    description: rest.description || (template?.description ?? ''),
    priority: rest.priority === 'none' ? (template?.priority ?? 'none') : rest.priority,
    status: holderId || inCurrentCycle ? ('todo' as const) : ('backlog' as const),
    holderId,
    nextStep: holder ? note : undefined,
    labelIds: labelIds.length > 0 ? labelIds : (template?.labelIds ?? []),
    subIssues: template?.subIssues,
    projectId: project
      ? findByName(place.projects, 'project', project).id
      : (template?.projectId ?? null),
    cycleId: inCurrentCycle ? requireOpenCycle(place, teamId).id : null,
    parentId: null,
    waitsOnIds,
  })
  if (!parent) {
    const { id } = chooseTeam(place, team)
    return createIssue(database, actor.id, id, describeFields(id))
  }
  return takeTurn(database, actor, parent, (transaction, found) => {
    const fields = describeFields(found.teamId)
    const home = place.projects.find(({ id }) => id === found.projectId)
    const projectId = fields.projectId ?? home?.id ?? null
    const subIssue = { ...fields, projectId, parentId: found.id }
    return createIssue(transaction, actor.id, found.teamId, subIssue)
  })
}
