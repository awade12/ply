import type { UpdateAgentInput } from '@tracker/contract'
import {
  agent,
  and,
  type Database,
  eq,
  isNull,
  issue,
  ne,
  type Transaction,
  user,
} from '@tracker/database'
import { notFound, requireAdmin, requireMember } from '../account/access.ts'
import { passIssue } from '../issue/change/pass-issue.ts'
import { handOverRepeats } from '../issue/repeat/hand-over-repeats.ts'
import { recordEvent } from '../live/record-event.ts'
import { createKey, hashKey } from './agent-key.ts'

async function requireManagedAgent(transaction: Transaction, agentId: string, actorId: string) {
  const [found] = await transaction
    .select()
    .from(agent)
    .where(eq(agent.userId, agentId))
    .for('update')
  if (!found) throw notFound()
  await requireMember(transaction, found.organizationId, actorId)
  if (found.responsibleId !== actorId) {
    await requireAdmin(transaction, found.organizationId, actorId)
  }
  return found
}

export function editAgent(
  database: Database,
  actorId: string,
  agentId: string,
  { name, purpose }: UpdateAgentInput,
) {
  return database.transaction(async (transaction) => {
    const { organizationId } = await requireManagedAgent(transaction, agentId, actorId)
    if (name !== undefined) {
      await transaction.update(user).set({ name }).where(eq(user.id, agentId))
    }
    if (purpose !== undefined) {
      await transaction.update(agent).set({ purpose }).where(eq(agent.userId, agentId))
    }
    const detail = { agentId }
    await recordEvent(transaction, { organizationId, actorId, kind: 'agent-edited', detail })
  })
}

export function replaceKey(database: Database, actorId: string, agentId: string) {
  return database.transaction(async (transaction) => {
    const { organizationId } = await requireManagedAgent(transaction, agentId, actorId)
    const key = createKey()
    await transaction
      .update(agent)
      .set({ keyHash: hashKey(key), lastSeenAt: null })
      .where(eq(agent.userId, agentId))
    const detail = { agentId }
    await recordEvent(transaction, { organizationId, actorId, kind: 'agent-connected', detail })
    return { id: agentId, key }
  })
}

export function disconnectAgent(
  database: Database | Transaction,
  actorId: string,
  agentId: string,
) {
  return database.transaction(async (transaction) => {
    const { organizationId } = await requireManagedAgent(transaction, agentId, actorId)
    await transaction.update(agent).set({ keyHash: null }).where(eq(agent.userId, agentId))
    const held = await transaction
      .select({ id: issue.id })
      .from(issue)
      .where(and(eq(issue.holderId, agentId), ne(issue.status, 'done'), isNull(issue.deletedAt)))
    for (const { id } of held) {
      await passIssue(transaction, actorId, id, {
        holderId: actorId,
        nextStep: 'The agent was disconnected before it finished.',
      })
    }
    const leaving = { organizationId, actorId, userId: agentId, holderId: actorId }
    await handOverRepeats(transaction, leaving)
    const detail = { agentId }
    await recordEvent(transaction, { organizationId, actorId, kind: 'agent-disconnected', detail })
    return { returnedCount: held.length }
  })
}
