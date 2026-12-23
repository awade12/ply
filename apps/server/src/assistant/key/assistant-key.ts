// A key is locked before it's saved and only opened to call the provider. It never goes back to a browser.
// After AUTH_SECRET changes a key can't be opened, which counts as having none.
import {
  and,
  asc,
  assistantKey,
  type Database,
  desc,
  eq,
  member,
  or,
  sql,
  user,
} from '@tracker/database'
import { symmetricDecrypt, symmetricEncrypt } from 'better-auth/crypto'
import type { Services } from '../../services.ts'

type Owner = { organizationId: string; userId: string }

const ownedBy = ({ organizationId, userId }: Owner) =>
  and(eq(assistantKey.organizationId, organizationId), eq(assistantKey.userId, userId))

export async function saveAssistantKey(
  { database, environment }: Services,
  owner: Owner,
  key: string,
) {
  const lockedKey = await symmetricEncrypt({ key: environment.AUTH_SECRET, data: key })
  await database
    .insert(assistantKey)
    .values({ ...owner, lockedKey })
    .onConflictDoUpdate({
      target: [assistantKey.organizationId, assistantKey.userId],
      set: { lockedKey },
    })
}

export async function removeAssistantKey(database: Database, owner: Owner) {
  await database.delete(assistantKey).where(ownedBy(owner))
}

export async function shareAssistantKey(database: Database, owner: Owner, isShared: boolean) {
  await database.update(assistantKey).set({ isShared }).where(ownedBy(owner))
}

export async function findAssistantKey(
  { database, environment }: Services,
  { organizationId, userId }: Owner,
) {
  const usable = await database
    .select({
      ownerId: assistantKey.userId,
      ownerName: user.name,
      isShared: assistantKey.isShared,
      lockedKey: assistantKey.lockedKey,
    })
    .from(assistantKey)
    .innerJoin(user, eq(user.id, assistantKey.userId))
    .innerJoin(
      member,
      and(
        eq(member.userId, assistantKey.userId),
        eq(member.organizationId, assistantKey.organizationId),
      ),
    )
    .where(
      and(
        eq(assistantKey.organizationId, organizationId),
        or(eq(assistantKey.userId, userId), assistantKey.isShared),
      ),
    )
    .orderBy(desc(sql`${assistantKey.userId} = ${userId}`), asc(assistantKey.createdAt))

  for (const { lockedKey, ...rest } of usable) {
    const secret = await symmetricDecrypt({ key: environment.AUTH_SECRET, data: lockedKey }).catch(
      () => undefined,
    )
    if (secret) return { ...rest, secret }
  }
  return undefined
}
