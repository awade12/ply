// A key belongs to one person, so nobody else sees it and it makes no history.
import type { CreateKeyInput } from '@tracker/contract'
import { and, apiKey, type Database, desc, eq } from '@tracker/database'
import { notFound, requireMember } from '../account/access.ts'
import { createKey, hashKey } from '../agent/agent-key.ts'

export async function listKeys(database: Database, userId: string, organizationId: string) {
  await requireMember(database, organizationId, userId)
  return database
    .select({
      id: apiKey.id,
      name: apiKey.name,
      lastUsedAt: apiKey.lastUsedAt,
      createdAt: apiKey.createdAt,
    })
    .from(apiKey)
    .where(and(eq(apiKey.userId, userId), eq(apiKey.organizationId, organizationId)))
    .orderBy(desc(apiKey.createdAt))
}

export async function addKey(
  database: Database,
  userId: string,
  organizationId: string,
  { name }: CreateKeyInput,
) {
  await requireMember(database, organizationId, userId)
  const key = createKey('ply')
  await database.insert(apiKey).values({ userId, organizationId, name, keyHash: hashKey(key) })
  return { key }
}

export async function removeKey(database: Database, userId: string, keyId: string) {
  const removed = await database
    .delete(apiKey)
    .where(and(eq(apiKey.id, keyId), eq(apiKey.userId, userId)))
    .returning({ id: apiKey.id })
  if (removed.length === 0) throw notFound()
}
