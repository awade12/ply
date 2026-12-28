// An agent sees what the person who added it sees, so it follows every change.
import {
  agent,
  and,
  type Database,
  eq,
  inArray,
  member,
  type Transaction,
  team,
} from '@tracker/database'
import { requireMember } from '../../../account/access.ts'
import { recordEvent } from '../../../live/record-event.ts'
import { findPerson, lockMembers, refuse, requireRoleAbove } from '../member-rules.ts'
import { letGo } from './let-go.ts'

type Person = { organizationId: string; userId: string }

export async function requireOwnTeams(
  transaction: Transaction,
  organizationId: string,
  teamIds: string[] | null,
) {
  if (!teamIds) return
  const isOwn = and(eq(team.organizationId, organizationId), inArray(team.id, teamIds))
  if ((await transaction.$count(team, isOwn)) !== new Set(teamIds).size) {
    throw refuse('That team is not in this workspace')
  }
}

export async function saveTeams(
  transaction: Transaction,
  { organizationId, userId }: Person,
  teamIds: string[] | null,
) {
  const agents = await transaction
    .select({ id: agent.userId })
    .from(agent)
    .where(and(eq(agent.organizationId, organizationId), eq(agent.responsibleId, userId)))
  const changed = [userId, ...agents.map(({ id }) => id)]
  await transaction
    .update(member)
    .set({ teamIds })
    .where(and(eq(member.organizationId, organizationId), inArray(member.userId, changed)))
  return changed
}

export function changeTeams(
  database: Database,
  actorId: string,
  { organizationId, userId }: Person,
  chosen: string[] | null,
) {
  return database.transaction(async (transaction) => {
    await requireMember(transaction, organizationId, actorId)
    await lockMembers(transaction, organizationId)
    const person = await findPerson(transaction, organizationId, userId)
    await requireRoleAbove(transaction, organizationId, actorId, person.role)
    if (chosen && person.role !== 'member') throw refuse('Owners and admins see every team')
    const teamIds = chosen && [...new Set(chosen)]
    await requireOwnTeams(transaction, organizationId, teamIds)

    let freedCount = 0
    for (const changedId of await saveTeams(transaction, { organizationId, userId }, teamIds)) {
      if (!teamIds) break
      const leaving = { actorId, organizationId, userId: changedId, keptTeamIds: teamIds }
      freedCount += await letGo(transaction, leaving)
    }
    const detail = { userId, teamIds }
    await recordEvent(transaction, { organizationId, actorId, kind: 'member-changed', detail })
    return { freedCount }
  })
}
