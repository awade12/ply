import type { CreateProjectInput, UpdateProjectInput } from '@tracker/contract'
import { type Database, eq, project, type Transaction } from '@tracker/database'
import { HTTPException } from 'hono/http-exception'
import { isMember, requireMember, requireProject } from '../account/access.ts'
import { recordEvent } from '../live/record-event.ts'

async function requireLead(
  transaction: Transaction,
  organizationId: string,
  leadId?: string | null,
) {
  if (leadId && !(await isMember(transaction, organizationId, leadId))) {
    throw new HTTPException(422, { message: 'That person is not in this workspace' })
  }
}

export function createProject(
  database: Database | Transaction,
  actorId: string,
  organizationId: string,
  input: CreateProjectInput,
) {
  return database.transaction(async (transaction) => {
    await requireMember(transaction, organizationId, actorId)
    await requireLead(transaction, organizationId, input.leadId)
    const [created] = await transaction
      .insert(project)
      .values({ ...input, organizationId, creatorId: actorId })
      .returning()
    if (!created) throw new Error('The project was not saved')
    const { id: projectId } = created
    await recordEvent(transaction, { organizationId, projectId, actorId, kind: 'project-created' })
    return created
  })
}

export function updateProject(
  database: Database,
  actorId: string,
  projectId: string,
  input: UpdateProjectInput,
) {
  return database.transaction(async (transaction) => {
    const before = await requireProject(transaction, projectId, actorId)
    const { organizationId } = before
    if (Object.keys(input).length === 0) return before
    await requireLead(transaction, organizationId, input.leadId)
    const [after] = await transaction
      .update(project)
      .set(input)
      .where(eq(project.id, projectId))
      .returning()
    const detail = { fields: Object.keys(input) }
    await recordEvent(transaction, {
      organizationId,
      projectId,
      actorId,
      kind: 'project-edited',
      detail,
    })
    return after ?? before
  })
}
