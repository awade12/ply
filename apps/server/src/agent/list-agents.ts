import { agent, asc, type Database, desc, eq, sql, user } from '@tracker/database'

export function listAgents(database: Database, organizationId: string) {
  const isConnected = sql<boolean>`${agent.keyHash} is not null`
  return database
    .select({
      id: user.id,
      name: user.name,
      purpose: agent.purpose,
      responsibleId: agent.responsibleId,
      lastSeenAt: agent.lastSeenAt,
      isConnected,
    })
    .from(agent)
    .innerJoin(user, eq(user.id, agent.userId))
    .where(eq(agent.organizationId, organizationId))
    .orderBy(desc(isConnected), asc(agent.createdAt))
}
