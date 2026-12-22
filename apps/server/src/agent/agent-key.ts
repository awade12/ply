// Only a hash of each key is kept, so a key can be shown once and never read back.
import { createHash, randomBytes } from 'node:crypto'
import { agent, and, type Database, eq, member, user } from '@tracker/database'

const keyBytes = 32

export const hashKey = (key: string) => createHash('sha256').update(key).digest('hex')

export const createKey = (start = 'tracker') =>
  `${start}_${randomBytes(keyBytes).toString('base64url')}`

export async function isAgent(database: Database, userId: string) {
  return (await database.$count(agent, eq(agent.userId, userId))) > 0
}

export async function findAgentByKey(database: Database, key: string) {
  const [found] = await database
    .select({
      id: agent.userId,
      name: user.name,
      organizationId: agent.organizationId,
      responsibleId: agent.responsibleId,
      lastSeenAt: agent.lastSeenAt,
    })
    .from(agent)
    .innerJoin(user, eq(user.id, agent.userId))
    .innerJoin(
      member,
      and(eq(member.userId, agent.userId), eq(member.organizationId, agent.organizationId)),
    )
    .where(eq(agent.keyHash, hashKey(key)))
  return found
}
