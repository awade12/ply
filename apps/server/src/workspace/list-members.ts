import { agent, and, asc, type Database, eq, isNull, member, user } from '@tracker/database'

export function listMembers(database: Database, organizationId: string) {
  return database
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      role: member.role,
      joinedAt: member.createdAt,
    })
    .from(member)
    .innerJoin(user, eq(user.id, member.userId))
    .leftJoin(agent, eq(agent.userId, member.userId))
    .where(and(eq(member.organizationId, organizationId), isNull(agent.userId)))
    .orderBy(asc(member.createdAt))
}
