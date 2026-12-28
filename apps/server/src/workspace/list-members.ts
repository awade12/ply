import { agent, and, asc, type Database, eq, isNull, member, user } from '@tracker/database'
import { findTeamLimit, type Viewer } from '../account/limit/team-limit.ts'
import { keepSeen } from '../team/list-workspaces.ts'

export async function listMembers(database: Database, viewer: Viewer) {
  const limit = await findTeamLimit(database, viewer)
  const members = await database
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      role: member.role,
      teamIds: member.teamIds,
      joinedAt: member.createdAt,
    })
    .from(member)
    .innerJoin(user, eq(user.id, member.userId))
    .leftJoin(agent, eq(agent.userId, member.userId))
    .where(and(eq(member.organizationId, viewer.organizationId), isNull(agent.userId)))
    .orderBy(asc(member.createdAt))
  return members.map((each) => ({ ...each, teamIds: keepSeen(each.teamIds, limit) }))
}
