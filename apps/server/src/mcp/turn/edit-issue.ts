import { canAppearEarly, repeatInput, tooEarly, updateIssueInput } from '@tracker/contract'
import type { Database } from '@tracker/database'
import { z } from 'zod'
import { updateIssue } from '../../issue/change/update-issue.ts'
import type { Actor } from '../actor.ts'
import { findByName, findPerson, refuse } from '../place/find-by-name.ts'
import { findIssue, findIssueIds } from '../place/find-issue.ts'
import { type Place, requireOpenCycle } from '../place/load-place.ts'
import { takeTurn } from './take-turn.ts'

const name = z.string().trim().min(1)
const { every, nextOn, daysEarly, timeZone } = repeatInput.shape

export const editIssueInput = updateIssueInput
  .pick({ title: true, description: true, status: true, priority: true, dueOn: true })
  .extend({
    isOnRoadmap: updateIssueInput.shape.isOnRoadmap.describe(
      'Shows it on the team’s roadmap, which anyone may be able to read. Only when a person asked',
    ),
    roadmapTitle: updateIssueInput.shape.roadmapTitle.describe(
      'What the roadmap calls it, or null to use the title',
    ),
    roadmapText: updateIssueInput.shape.roadmapText.describe(
      'One plain sentence for the roadmap about what it means for people',
    ),
    labels: z.array(name).max(20).optional().describe('Every label it should have, by name'),
    project: name.nullable().optional().describe('The name of a project, or null for none'),
    cycle: z
      .enum(['current', 'none'])
      .optional()
      .describe('Puts it in the cycle the team is running now, or in none'),
    parent: name
      .nullable()
      .optional()
      .describe('Makes it a sub-issue of this issue, like APP-12, or of nothing with null'),
    waitingOn: z
      .array(name)
      .max(20)
      .optional()
      .describe('Every issue that has to be done before this one can start, like APP-12'),
    repeat: z
      .object({
        every,
        nextOn,
        daysEarly,
        timeZone: timeZone.unwrap().describe('Where the person is, like America/Chicago'),
        giveTo: name.optional().describe('Who gets the next one. Leave out for no one'),
      })
      .refine(canAppearEarly, tooEarly)
      .nullable()
      .optional()
      .describe('Makes a new copy of this issue come back, or stops it with null'),
  })

export function editIssue(
  database: Database,
  actor: Actor,
  place: Place,
  issueName: string,
  { labels, project, cycle, parent, waitingOn, repeat, ...fields }: z.output<typeof editIssueInput>,
) {
  if (actor.agent && fields.status === 'done') throw refuse('Only a person can mark it as done')
  return takeTurn(database, actor, issueName, async (transaction, { id, teamId }) =>
    updateIssue(transaction, actor.id, id, {
      ...fields,
      ...(labels && {
        labelIds: labels.map((label) => findByName(place.labels, 'label', label).id),
      }),
      ...(project !== undefined && {
        projectId: project && findByName(place.projects, 'project', project).id,
      }),
      ...(cycle && { cycleId: cycle === 'none' ? null : requireOpenCycle(place, teamId).id }),
      ...(parent !== undefined && {
        parentId: parent && (await findIssue(transaction, actor.organizationId, parent)).id,
      }),
      ...(repeat !== undefined && {
        repeat: repeat && {
          ...repeat,
          holderId: repeat.giveTo ? findPerson(place.people, repeat.giveTo).id : null,
        },
      }),
      ...(waitingOn && {
        waitsOnIds: await findIssueIds(transaction, actor.organizationId, waitingOn),
      }),
    }),
  )
}
