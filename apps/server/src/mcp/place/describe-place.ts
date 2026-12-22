import type { Actor } from '../actor.ts'
import type { Place } from './load-place.ts'

const maxPastCycles = 3

export function describeProject(project: Place['projects'][number], { people }: Place) {
  const { name, summary, status, dueOn, leadId, issueCount, activeCount, doneCount } = project
  const lead = people.find(({ id }) => id === leadId)?.name ?? null
  return { name, summary, status, dueOn, lead, issueCount, activeCount, doneCount }
}

function describeCycles({ cycles }: Place, teamId: string) {
  const own = cycles.filter((cycle) => cycle.teamId === teamId)
  const current = own.find(({ finishedAt }) => !finishedAt)
  return {
    currentCycle: current
      ? { number: current.number, startsOn: current.startsOn, endsOn: current.endsOn }
      : null,
    pastCycles: own
      .filter(({ finishedAt }) => finishedAt)
      .slice(0, maxPastCycles)
      .map(({ number, startsOn, endsOn, issueCount, doneCount }) => ({
        number,
        startsOn,
        endsOn,
        issueCount,
        doneCount,
      })),
  }
}

export function describePlace(place: Place, actor: Actor, today: string) {
  const { name, teams, people, labels, projects, templates } = place
  return {
    workspace: name,
    today,
    you: actor.name,
    people: people.filter(({ agentId }) => !agentId).map((person) => person.name),
    otherAgents: people
      .filter(({ id, agentId }) => agentId && id !== actor.id)
      .map((other) => other.name),
    teams: teams.map((team) => ({
      code: team.code,
      name: team.name,
      ...describeCycles(place, team.id),
      templates: templates
        .filter(({ teamId }) => teamId === team.id)
        .map((template) => template.name),
    })),
    projects: projects.map((project) => describeProject(project, place)),
    labels: labels.map((label) => label.name),
  }
}
