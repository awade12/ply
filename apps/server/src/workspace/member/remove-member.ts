// Agents the person added are disconnected, because the person has seen their keys.
import {
  agent,
  and,
  apiKey,
  assistantChat,
  assistantKey,
  type Database,
  eq,
  invitation,
  isNotNull,
  member,
  session,
  type Transaction,
} from '@tracker/database'
import { requireMember } from '../../account/access.ts'
import { disconnectAgent } from '../../agent/change-agent.ts'
import { disconnectApp, listConnections } from '../../connection/connections.ts'
import { recordEvent } from '../../live/record-event.ts'
import { findPerson, lockMembers, refuse, requireRoleAbove } from './member-rules.ts'
import { letGo } from './teams/let-go.ts'

type Leaving = { actorId: string; organizationId: string; userId: string }

async function closeAccess(transaction: Transaction, { actorId, organizationId, userId }: Leaving) {
  await transaction
    .delete(apiKey)
    .where(and(eq(apiKey.userId, userId), eq(apiKey.organizationId, organizationId)))
  for (const table of [assistantKey, assistantChat]) {
    await transaction
      .delete(table)
      .where(and(eq(table.userId, userId), eq(table.organizationId, organizationId)))
  }
  for (const { id } of await listConnections(transaction, userId, organizationId)) {
    await disconnectApp(transaction, userId, id)
  }
  const added = await transaction
    .select({ id: agent.userId })
    .from(agent)
    .where(
      and(
        eq(agent.organizationId, organizationId),
        eq(agent.responsibleId, userId),
        isNotNull(agent.keyHash),
      ),
    )
  for (const { id } of added) await disconnectAgent(transaction, actorId, id)
  await transaction
    .update(agent)
    .set({ responsibleId: actorId })
    .where(and(eq(agent.organizationId, organizationId), eq(agent.responsibleId, userId)))
  await transaction
    .update(invitation)
    .set({ status: 'canceled' })
    .where(
      and(
        eq(invitation.organizationId, organizationId),
        eq(invitation.inviterId, userId),
        eq(invitation.status, 'pending'),
      ),
    )
  await transaction
    .update(session)
    .set({ activeOrganizationId: null })
    .where(and(eq(session.userId, userId), eq(session.activeOrganizationId, organizationId)))
}

export function removeMember(
  database: Database,
  actorId: string,
  organizationId: string,
  userId: string,
) {
  return database.transaction(async (transaction) => {
    await requireMember(transaction, organizationId, actorId)
    await lockMembers(transaction, organizationId)
    const person = await findPerson(transaction, organizationId, userId)
    await requireRoleAbove(transaction, organizationId, actorId, person.role)
    if (userId === actorId) throw refuse("You can't remove yourself")

    const leaving = { actorId, organizationId, userId }
    await transaction.delete(member).where(eq(member.id, person.id))
    const freedCount = await letGo(transaction, leaving)
    await closeAccess(transaction, leaving)
    await recordEvent(transaction, {
      organizationId,
      actorId,
      kind: 'member-removed',
      detail: { userId },
    })
    return { freedCount }
  })
}
