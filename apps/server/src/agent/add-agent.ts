// The address ends in .invalid, which can never receive email.
import { randomUUID } from 'node:crypto'
import type { createAgentInput } from '@tracker/contract'
import { agent, type Database, member, user } from '@tracker/database'
import type { z } from 'zod'
import { requireMember } from '../account/access.ts'
import { findTeamLimit } from '../account/limit/team-limit.ts'
import { recordEvent } from '../live/record-event.ts'
import { createKey, hashKey } from './agent-key.ts'

export function addAgent(
  database: Database,
  actorId: string,
  organizationId: string,
  { name, purpose }: z.output<typeof createAgentInput>,
) {
  return database.transaction(async (transaction) => {
    await requireMember(transaction, organizationId, actorId)
    const teamIds = await findTeamLimit(transaction, { id: actorId, organizationId })
    const id = randomUUID()
    const key = createKey()
    await transaction.insert(user).values({ id, name, email: `${id}@agents.invalid` })
    await transaction
      .insert(member)
      .values({ id: randomUUID(), organizationId, userId: id, teamIds, createdAt: new Date() })
    await transaction.insert(agent).values({
      userId: id,
      organizationId,
      responsibleId: actorId,
      purpose,
      keyHash: hashKey(key),
    })
    await recordEvent(transaction, {
      organizationId,
      actorId,
      kind: 'agent-added',
      detail: { agentId: id },
    })
    return { id, key }
  })
}
