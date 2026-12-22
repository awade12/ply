// API keys start with "ply_" and only work on /api/v1. Agent keys start with "tracker_" and only work on /api/mcp.
import { and, apiKey, type Database, eq, member, user } from '@tracker/database'
import { hashKey } from '../agent/agent-key.ts'

const usedEveryMilliseconds = 60_000

export const readKey = (header = '') => header.match(/^Bearer\s+(ply_\S+)$/i)?.[1]

export async function findKey(database: Database, key: string) {
  const [found] = await database
    .select({
      id: apiKey.id,
      name: apiKey.name,
      organizationId: apiKey.organizationId,
      lastUsedAt: apiKey.lastUsedAt,
      user: { id: user.id, name: user.name, email: user.email },
    })
    .from(apiKey)
    .innerJoin(user, eq(user.id, apiKey.userId))
    .innerJoin(
      member,
      and(eq(member.userId, apiKey.userId), eq(member.organizationId, apiKey.organizationId)),
    )
    .where(eq(apiKey.keyHash, hashKey(key)))
  if (found) await markUsed(database, found)
  return found
}

async function markUsed(
  database: Database,
  { id, lastUsedAt }: Pick<typeof apiKey.$inferSelect, 'id' | 'lastUsedAt'>,
) {
  const now = new Date()
  if (lastUsedAt && now.getTime() - lastUsedAt.getTime() < usedEveryMilliseconds) return
  await database.update(apiKey).set({ lastUsedAt: now }).where(eq(apiKey.id, id))
}
