import { projectColors, projectStatuses } from '@tracker/contract'
import { z } from 'zod'
import { notFound } from '../../account/access.ts'
import { listProjects } from '../../project/list-projects.ts'
import type { Place } from '../request/endpoint.ts'
import { day, formatMoment, id, moment, personId } from '../request/shapes.ts'

const count = z.number().int()

export const projectShape = z
  .object({
    id,
    name: z.string(),
    summary: z.string(),
    status: z.enum(projectStatuses),
    color: z.enum(projectColors),
    leadId: personId.nullable(),
    dueOn: day.nullable(),
    issueCount: count,
    activeCount: count.describe('Issues in progress or in review'),
    doneCount: count,
    createdAt: moment,
  })
  .meta({ id: 'Project' })

export async function readProjects({ database, actor }: Place) {
  const rows = await listProjects(database, actor.organizationId)
  return rows.map((row) => ({ ...row, createdAt: formatMoment(row.createdAt) }))
}

export async function readProject(caller: Place, projectId: string) {
  const found = (await readProjects(caller)).find((project) => project.id === projectId)
  if (!found) throw notFound()
  return found
}
