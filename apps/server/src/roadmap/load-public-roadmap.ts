// Anyone can read this without signing in, so it picks each field by hand and never sends ids, names or descriptions.
import { findStage, maxShipped, type RoadmapStage } from '@tracker/contract'
import {
  and,
  asc,
  type Database,
  desc,
  eq,
  isNull,
  issue,
  organization,
  sql,
  team,
} from '@tracker/database'
import { notFound } from '../account/access.ts'

const isPublic = and(eq(team.hasRoadmap, true), eq(team.isRoadmapPublic, true))

export const matchName = (name: string) => eq(team.roadmapName, name.toLowerCase())

export const matchTeam = (slug: string, code: string) =>
  and(eq(organization.slug, slug), eq(team.code, code.toUpperCase()))

export async function loadPublicRoadmap(database: Database, match: ReturnType<typeof matchTeam>) {
  const [home] = await database
    .select({
      id: team.id,
      organizationId: team.organizationId,
      team: team.name,
      workspace: organization.name,
    })
    .from(team)
    .innerJoin(organization, eq(organization.id, team.organizationId))
    .where(and(match, isPublic))
  if (!home) throw notFound()

  const [teams, found] = await Promise.all([
    database
      .select({ id: team.id })
      .from(team)
      .where(eq(team.organizationId, home.organizationId))
      .orderBy(asc(team.createdAt), asc(team.id)),
    database
      .select({
        status: issue.status,
        title: sql<string>`coalesce(${issue.roadmapTitle}, ${issue.title})`,
        text: issue.roadmapText,
        finishedAt: issue.finishedAt,
      })
      .from(issue)
      .where(and(eq(issue.teamId, home.id), eq(issue.isOnRoadmap, true), isNull(issue.deletedAt)))
      .orderBy(desc(issue.finishedAt), asc(issue.position), desc(issue.number)),
  ])
  const pick = (stage: RoadmapStage) =>
    found
      .filter(({ status }) => findStage(status) === stage)
      .map(({ title, text }) => ({ title, text }))

  return {
    workspace: home.workspace,
    team: home.team,
    avatar: teams.findIndex(({ id }) => id === home.id),
    now: pick('now'),
    next: pick('next'),
    later: pick('later'),
    shipped: found
      .filter(({ status }) => findStage(status) === 'shipped')
      .slice(0, maxShipped)
      .map(({ title, finishedAt }) => ({ title, finishedAt })),
  }
}
