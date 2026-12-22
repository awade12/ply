// Access is checked against the consent on every request, so disconnecting works at once.
import {
  and,
  type Database,
  desc,
  eq,
  member,
  oauthAccessToken,
  oauthClient,
  oauthConsent,
  oauthRefreshToken,
  type Transaction,
  user,
} from '@tracker/database'
import { notFound } from '../account/access.ts'
import { nameApp } from './name-app.ts'

type Grant = { userId: string; clientId: string; organizationId: string }

export async function findConnection(
  database: Database,
  { userId, clientId, organizationId }: Grant,
) {
  const [found] = await database
    .select({ id: user.id, name: user.name, appName: oauthClient.name })
    .from(oauthConsent)
    .innerJoin(user, eq(user.id, oauthConsent.userId))
    .innerJoin(oauthClient, eq(oauthClient.clientId, oauthConsent.clientId))
    .innerJoin(member, and(eq(member.userId, user.id), eq(member.organizationId, organizationId)))
    .where(
      and(
        eq(oauthConsent.userId, userId),
        eq(oauthConsent.clientId, clientId),
        eq(oauthConsent.referenceId, organizationId),
      ),
    )
  return found && { ...found, appName: nameApp(found.appName) }
}

export async function listConnections(
  database: Database | Transaction,
  userId: string,
  organizationId: string,
) {
  const found = await database
    .select({
      id: oauthConsent.id,
      name: oauthClient.name,
      connectedAt: oauthConsent.updatedAt,
    })
    .from(oauthConsent)
    .innerJoin(oauthClient, eq(oauthClient.clientId, oauthConsent.clientId))
    .where(and(eq(oauthConsent.userId, userId), eq(oauthConsent.referenceId, organizationId)))
    .orderBy(desc(oauthConsent.updatedAt))
  return found.map((connection) => ({ ...connection, name: nameApp(connection.name) }))
}

export function disconnectApp(
  database: Database | Transaction,
  userId: string,
  connectionId: string,
) {
  return database.transaction(async (transaction) => {
    const [removed] = await transaction
      .delete(oauthConsent)
      .where(and(eq(oauthConsent.id, connectionId), eq(oauthConsent.userId, userId)))
      .returning()
    if (!removed?.referenceId) throw notFound()
    for (const token of [oauthAccessToken, oauthRefreshToken]) {
      await transaction
        .delete(token)
        .where(
          and(
            eq(token.userId, userId),
            eq(token.clientId, removed.clientId),
            eq(token.referenceId, removed.referenceId),
          ),
        )
    }
  })
}
