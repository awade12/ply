// The names an agent can use, loaded once for each request.
import {
  agent,
  and,
  cycle,
  type Database,
  desc,
  eq,
  label,
  member,
  organization,
  team,
  user,
} from '@tracker/database'
import { isTeamSeen, type Viewer } from '../../account/limit/team-limit.ts'
import { listProjects } from '../../project/list-projects.ts'
import { listTemplates } from '../../template/list-templates.ts'
import { findByName, refuse } from './find-by-name.ts'

export async function loadPlace(
  database: Database,
  { id, organizationId }: Viewer,
  address: string,
) {
  const viewer = { id, organizationId }
  const isSeen = and(eq(team.organizationId, organizationId), isTeamSeen(id))
  const [[home], teams, cycles, people, labels, projects, templates] = await Promise.all([
    database
      .select({ name: organization.name, slug: organization.slug })
      .from(organization)
      .where(eq(organization.id, organizationId)),
    database
      .select({
        id: team.id,
        name: team.name,
        code: team.code,
        hasSort: team.hasSort,
        hasRecap: team.hasRecap,
      })
      .from(team)
      .where(isSeen),
    database
      .select({
        id: cycle.id,
        teamId: cycle.teamId,
        number: cycle.number,
        startsOn: cycle.startsOn,
        endsOn: cycle.endsOn,
        finishedAt: cycle.finishedAt,
        issueCount: cycle.issueCount,
        doneCount: cycle.doneCount,
      })
      .from(cycle)
      .innerJoin(team, eq(team.id, cycle.teamId))
      .where(isSeen)
      .orderBy(desc(cycle.number)),
    database
      .select({ id: user.id, name: user.name, agentId: agent.userId })
      .from(member)
      .innerJoin(user, eq(user.id, member.userId))
      .leftJoin(agent, eq(agent.userId, user.id))
      .where(and(eq(member.organizationId, organizationId))),
    database
      .select({ id: label.id, name: label.name, color: label.color })
      .from(label)
      .where(eq(label.organizationId, organizationId)),
    listProjects(database, viewer),
    listTemplates(database, viewer),
  ])
  return {
    viewer,
    name: home?.name,
    home: `${address}/${home?.slug}`,
    teams,
    cycles,
    people,
    labels,
    projects,
    templates,
  }
}

export type Place = Awaited<ReturnType<typeof loadPlace>>

export function chooseTeam(place: Place, code?: string) {
  const teams = place.teams.map((item) => ({ ...item, name: item.code }))
  const [only, ...others] = teams
  if (!code && only && others.length === 0) return only
  if (!code) throw refuse(`Say which team: ${teams.map(({ name }) => name).join(', ')}`)
  return findByName(teams, 'team', code)
}

export function chooseTemplate(place: Place, name: string, code?: string) {
  const { id } = chooseTeam(place, code)
  const own = place.templates.filter(({ teamId }) => teamId === id)
  return findByName(own, 'template', name)
}

export function requireOpenCycle(place: Place, teamId: string) {
  const found = place.cycles.find((item) => item.teamId === teamId && !item.finishedAt)
  if (!found) throw refuse('This team has no cycle running')
  return found
}
