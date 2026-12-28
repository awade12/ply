// The share locks stop a cycle from finishing, a person from being removed, or an agent from disconnecting,
// while it is being given an issue,
// and stop a parent from becoming a sub-issue itself.
import type { UpdateIssueInput } from '@tracker/contract'
import {
  agent,
  and,
  cycle,
  eq,
  inArray,
  isNull,
  issue,
  label,
  member,
  project,
  type Transaction,
  type team,
} from '@tracker/database'
import { HTTPException } from 'hono/http-exception'
import { canSeeTeam, isProjectSeen } from '../../../account/limit/team-limit.ts'

type Home = Pick<typeof team.$inferSelect, 'id' | 'organizationId'>
type Links = Pick<UpdateIssueInput, 'projectId' | 'cycleId' | 'labelIds'> & {
  holderId?: string | null
  parentId?: string | null
}

const refuse = (message: string) => new HTTPException(422, { message })

export async function requireLinks(
  transaction: Transaction,
  actorId: string,
  home: Home,
  links: Links,
) {
  const { holderId, projectId, cycleId, parentId, labelIds = [] } = links
  if (holderId) {
    const [person] = await transaction
      .select({ teamIds: member.teamIds })
      .from(member)
      .where(and(eq(member.organizationId, home.organizationId), eq(member.userId, holderId)))
      .for('share')
    if (!person) throw refuse('That person is not in this workspace')
    if (!canSeeTeam(person.teamIds, home.id)) throw refuse('That person can’t see this team')
    const [found] = await transaction
      .select({ keyHash: agent.keyHash })
      .from(agent)
      .where(eq(agent.userId, holderId))
      .for('share')
    if (found && !found.keyHash) throw refuse('That agent is disconnected')
  }
  if (projectId) {
    const [found] = await transaction
      .select({ id: project.id })
      .from(project)
      .where(
        and(
          eq(project.id, projectId),
          eq(project.organizationId, home.organizationId),
          isNull(project.deletedAt),
          isProjectSeen(actorId),
        ),
      )
    if (!found) throw refuse('That project is not in this workspace')
  }
  if (cycleId) {
    const [found] = await transaction
      .select({ id: cycle.id })
      .from(cycle)
      .where(and(eq(cycle.id, cycleId), eq(cycle.teamId, home.id), isNull(cycle.finishedAt)))
      .for('share')
    if (!found) throw refuse('That cycle is finished or belongs to another team')
  }
  if (parentId) {
    const [found] = await transaction
      .select({ id: issue.id })
      .from(issue)
      .where(
        and(
          eq(issue.id, parentId),
          eq(issue.teamId, home.id),
          isNull(issue.parentId),
          isNull(issue.deletedAt),
        ),
      )
      .for('share')
    if (!found) throw refuse('That issue is in another team or is already a sub-issue')
  }
  if (labelIds.length > 0) {
    const found = await transaction.$count(
      label,
      and(inArray(label.id, labelIds), eq(label.organizationId, home.organizationId)),
    )
    if (found !== new Set(labelIds).size) throw refuse('That label is not in this workspace')
  }
}
