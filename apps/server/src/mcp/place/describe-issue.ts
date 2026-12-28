import { showMentions } from '@tracker/contract'
import type { Database } from '@tracker/database'
import { loadIssue } from '../../issue/read/load-issue.ts'
import { findIssue } from './find-issue.ts'
import type { Place } from './load-place.ts'

type LoadedIssue = Awaited<ReturnType<typeof loadIssue>>
type Issue = LoadedIssue['issue']

const findName = (place: Place, id: unknown) =>
  id ? (place.people.find((person) => person.id === id)?.name ?? 'Someone who left') : null

export function nameIssue(place: Place, { teamId, number }: Pick<Issue, 'teamId' | 'number'>) {
  const code = place.teams.find(({ id }) => id === teamId)?.code
  return { name: `${code}-${number}`, link: `${place.home}/${code}/${number}` }
}

export function summarizeIssue(issue: Issue, place: Place) {
  return {
    issue: nameIssue(place, issue).name,
    title: issue.title,
    status: issue.status,
    priority: issue.priority,
    dueOn: issue.dueOn,
    whoseMove: findName(place, issue.holderId),
    passedBy: findName(place, issue.passerId),
    whatToDoNext: issue.nextStep,
    repeats: issue.repeat && {
      every: issue.repeat.every,
      nextOn: issue.repeat.nextOn,
      daysEarly: issue.repeat.daysEarly,
      goesTo: findName(place, issue.repeat.holderId),
    },
    waitingOn: issue.waitsOn
      .filter(({ status }) => status !== 'done')
      .map((blocker) => (blocker.isHidden ? blocker.title : nameIssue(place, blocker).name)),
  }
}

function describeEvent(
  { id, kind, actorId, detail, createdAt, reactions }: LoadedIssue['events'][number],
  place: Place,
) {
  const { text, nextStep, from, to, fields, how, title, name } = detail
  const isPass = kind === 'issue-passed'
  return {
    at: createdAt,
    who: findName(place, actorId),
    did: kind,
    comment: kind === 'commented' ? id : undefined,
    text: typeof text === 'string' ? showMentions(text) : nextStep || undefined,
    from: isPass ? findName(place, from) : from,
    to: isPass ? findName(place, to) : to,
    fields,
    file: name,
    reactions:
      reactions.length > 0
        ? reactions.map(({ name, personIds }) => ({
            name,
            from: personIds.map((personId) => findName(place, personId)),
          }))
        : undefined,
    because: kind === 'issue-freed' && title ? `${title} was ${how}` : undefined,
  }
}

export async function describeIssue(database: Database, place: Place, name: string) {
  const { teamId, number } = await findIssue(database, place.viewer, name)
  const { issue, parent, subIssues, waiters, events, files } = await loadIssue(
    database,
    place.viewer,
    teamId,
    number,
  )
  const project = place.projects.find(({ id }) => id === issue.projectId)
  return {
    ...summarizeIssue(issue, place),
    link: nameIssue(place, issue).link,
    description: issue.description,
    labels: place.labels.filter(({ id }) => issue.labelIds.includes(id)).map((label) => label.name),
    project: project ? { name: project.name, summary: project.summary } : null,
    onRoadmap: issue.isOnRoadmap && {
      title: issue.roadmapTitle ?? issue.title,
      text: issue.roadmapText,
    },
    parent: parent && summarizeIssue(parent, place),
    subIssues: subIssues.map((subIssue) => summarizeIssue(subIssue, place)),
    holdsUp: waiters.map((waiter) => summarizeIssue(waiter, place)),
    files: files.map(({ id, name, type, size }) => ({ file: id, name, type, bytes: size })),
    activity: events.map((event) => describeEvent(event, place)),
  }
}
