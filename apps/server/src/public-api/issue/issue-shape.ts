import { issuePriorities, issueStatuses, repeatRhythms } from '@tracker/contract'
import { and, eq, issue, organization, team } from '@tracker/database'
import { z } from 'zod'
import { notFound } from '../../account/access.ts'
import { isTeamSeen } from '../../account/limit/team-limit.ts'
import { selectIssues } from '../../issue/read/select-issues.ts'
import type { Place } from '../request/endpoint.ts'
import { day, formatMoment, id, moment, personId } from '../request/shapes.ts'

export const issueShape = z
  .object({
    id,
    key: z.string().describe('What people call it, like APP-21'),
    url: z.url(),
    teamId: id,
    title: z.string(),
    description: z.string().describe('Markdown'),
    status: z.enum(issueStatuses),
    priority: z.enum(issuePriorities),
    holderId: personId.nullable().describe('The person or agent whose move it is'),
    heldSince: moment.nullable(),
    passedById: personId.nullable(),
    nextStep: z.string().nullable().describe('The note that came with the pass'),
    projectId: id.nullable(),
    cycleId: id.nullable(),
    parentId: id.nullable(),
    dueOn: day.nullable(),
    labelIds: z.array(id),
    waitsOnIds: z.array(id).describe('Issues that have to be done before this one can start'),
    repeat: z
      .object({
        every: z.enum(repeatRhythms),
        nextOn: day.describe('The day the next one is due'),
        daysEarly: z.int().describe('How many days before that it appears'),
        holderId: personId.nullable().describe('Whose move the next one is'),
        timeZone: z.string(),
      })
      .nullable()
      .describe('Set on the newest issue of a series'),
    isOnRoadmap: z.boolean().describe('Whether the team’s roadmap shows it'),
    roadmapTitle: z.string().nullable().describe('Shown there instead of the title'),
    roadmapText: z.string().nullable().describe('One sentence for the people who read it'),
    creatorId: personId.nullable(),
    createdAt: moment,
    updatedAt: moment,
    finishedAt: moment.nullable(),
  })
  .meta({ id: 'Issue' })

type Row = Awaited<ReturnType<typeof selectIssues>>[number]

export async function loadNames({ database, actor, address }: Place) {
  const [[home], teams] = await Promise.all([
    database
      .select({ slug: organization.slug })
      .from(organization)
      .where(eq(organization.id, actor.organizationId)),
    database
      .select({ id: team.id, code: team.code })
      .from(team)
      .where(and(eq(team.organizationId, actor.organizationId), isTeamSeen(actor.id))),
  ])
  if (!home) throw notFound()
  const url = new URL(home.slug, address).href
  return { url, codes: new Map(teams.map((found) => [found.id, found.code])) }
}

export type Names = Awaited<ReturnType<typeof loadNames>>

export function showIssue(row: Row, { url, codes }: Names): z.input<typeof issueShape> {
  const code = codes.get(row.teamId) ?? ''
  return {
    ...row,
    key: `${code}-${row.number}`,
    url: `${url}/${code}/${row.number}`,
    passedById: row.passerId,
    waitsOnIds: row.waitsOn.map((blocker) => blocker.id),
    heldSince: formatMoment(row.heldSince),
    createdAt: formatMoment(row.createdAt),
    updatedAt: formatMoment(row.updatedAt),
    finishedAt: formatMoment(row.finishedAt),
  }
}

export async function readIssue(place: Place, issueId: string) {
  const [[found], names] = await Promise.all([selectOwn(place, issueId), loadNames(place)])
  if (!found || !names.codes.has(found.teamId)) throw notFound()
  return showIssue(found, names)
}

const selectOwn = ({ database, actor }: Place, issueId: string) =>
  selectIssues(database, actor.id, eq(issue.id, issueId))
