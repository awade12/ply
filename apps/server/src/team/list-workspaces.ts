import { sidebarLayout } from '@tracker/contract'
import {
  agent,
  and,
  asc,
  type Database,
  eq,
  image,
  inArray,
  label,
  member,
  organization,
  savedView,
  sql,
  team,
  user,
} from '@tracker/database'

export async function listWorkspaces(database: Database, userId: string) {
  const workspaces = await database
    .select({
      id: organization.id,
      name: organization.name,
      slug: organization.slug,
      logoId: image.id,
      role: member.role,
      sidebar: member.sidebar,
    })
    .from(organization)
    .innerJoin(member, eq(member.organizationId, organization.id))
    .leftJoin(image, eq(image.organizationId, organization.id))
    .where(eq(member.userId, userId))
    .orderBy(asc(organization.createdAt))

  const ids = workspaces.map(({ id }) => id)
  const [teams, people, labels, views] = await Promise.all([
    database
      .select({
        id: team.id,
        organizationId: team.organizationId,
        name: team.name,
        code: team.code,
        stuckAfterDays: team.stuckAfterDays,
        hasCycles: team.hasCycles,
        hasSort: team.hasSort,
        hasRecap: team.hasRecap,
        hasRoadmap: team.hasRoadmap,
        isRoadmapPublic: team.isRoadmapPublic,
        roadmapName: team.roadmapName,
      })
      .from(team)
      .where(inArray(team.organizationId, ids))
      .orderBy(asc(team.createdAt), asc(team.id)),
    database
      .select({
        id: user.id,
        name: user.name,
        organizationId: member.organizationId,
        isAgent: sql<boolean>`${agent.userId} is not null`,
        isConnected: sql<boolean>`${agent.userId} is null or ${agent.keyHash} is not null`,
      })
      .from(member)
      .innerJoin(user, eq(user.id, member.userId))
      .leftJoin(agent, eq(agent.userId, member.userId))
      .where(inArray(member.organizationId, ids))
      .orderBy(asc(member.createdAt)),
    database
      .select({
        id: label.id,
        organizationId: label.organizationId,
        name: label.name,
        color: label.color,
      })
      .from(label)
      .where(inArray(label.organizationId, ids))
      .orderBy(asc(label.name)),
    database
      .select({
        id: savedView.id,
        organizationId: team.organizationId,
        teamId: savedView.teamId,
        name: savedView.name,
        filters: savedView.filters,
      })
      .from(savedView)
      .innerJoin(team, eq(team.id, savedView.teamId))
      .where(and(eq(savedView.userId, userId), inArray(team.organizationId, ids)))
      .orderBy(asc(savedView.createdAt)),
  ])

  return workspaces.map((workspace) => ({
    ...workspace,
    sidebar: sidebarLayout.parse(workspace.sidebar),
    teams: teams.filter(({ organizationId }) => organizationId === workspace.id),
    people: people.filter(({ organizationId }) => organizationId === workspace.id),
    labels: labels.filter(({ organizationId }) => organizationId === workspace.id),
    views: views.filter(({ organizationId }) => organizationId === workspace.id),
  }))
}
