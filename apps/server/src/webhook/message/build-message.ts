// Messages are written when they are sent, so they show how things are now, not when they were queued.
// Nothing is sent when there is nothing left to say, like a move that was already taken back.
import { showMentions, stripMarkdown } from '@tracker/contract'
import { cycle, eq, type event, issue, project, team, user } from '@tracker/database'
import { showComments } from '../../public-api/issue/comment-shape.ts'
import { readIssue } from '../../public-api/issue/issue-shape.ts'
import { showCycle } from '../../public-api/plan/cycle-shape.ts'
import { readProjects } from '../../public-api/plan/project-shape.ts'
import type { Place } from '../../public-api/request/endpoint.ts'
import { isSomeonesMove } from '../queue-deliveries.ts'
import type { Message, MessageType } from './message-shapes.ts'

type Event = typeof event.$inferSelect
type PickContent<Each> = Each extends Message ? Pick<Each, 'type' | 'data' | 'text'> : never
type Content = PickContent<Message>

const maxTextLength = 200

const fieldNames = new Map([
  ['project', 'projectId'],
  ['cycle', 'cycleId'],
  ['parent issue', 'parentId'],
  ['due date', 'dueOn'],
  ['labels', 'labelIds'],
  ['issues it waits on', 'waitsOnIds'],
])

function listChanged({ kind, detail }: Event) {
  if (kind === 'status-changed') return ['status']
  if (kind === 'issue-passed') return ['holderId', 'nextStep']
  if (kind === 'issue-freed') return ['waitsOnIds']
  if (kind.startsWith('file-')) return ['files']
  const fields = Array.isArray(detail.fields) ? detail.fields.map(String) : []
  return fields.map((field) => fieldNames.get(field) ?? field)
}

const shorten = (text: string) =>
  text.length > maxTextLength ? `${text.slice(0, maxTextLength)}…` : text

async function findPerson({ database }: Place, personId: string | null) {
  if (!personId) return null
  const [found] = await database
    .select({ id: user.id, name: user.name })
    .from(user)
    .where(eq(user.id, personId))
  return found ?? null
}

async function writeIssue(
  place: Place,
  type: MessageType,
  saved: Event,
  who: string,
): Promise<Content | null> {
  const [row] = await place.database
    .select({ id: issue.id, number: issue.number, code: team.code, deletedAt: issue.deletedAt })
    .from(issue)
    .innerJoin(team, eq(team.id, issue.teamId))
    .where(eq(issue.id, saved.issueId ?? ''))
  if (!row) return null
  const key = `${row.code}-${row.number}`
  if (type === 'issue.deleted') {
    return { type, text: `${who} deleted ${key}`, data: { issue: { id: row.id, key } } }
  }
  if (row.deletedAt) return null
  const found = await readIssue(place, row.id)
  const name = `${key}: ${found.title}`
  switch (type) {
    case 'issue.created':
      return { type, text: `${who} created ${name}`, data: { issue: found } }
    case 'issue.restored':
      return { type, text: `${who} brought back ${name}`, data: { issue: found } }
    case 'issue.updated': {
      const data = { issue: found, changed: listChanged(saved) }
      return { type, text: `${who} changed ${name}`, data }
    }
    case 'move.started': {
      const holder = await findPerson(place, found.holderId)
      if (!holder || !(await isSomeonesMove(place.database, row.id))) return null
      const next = found.nextStep ? `. Next: ${shorten(found.nextStep)}` : ''
      return { type, text: `It’s ${holder.name}’s move on ${name}${next}`, data: { issue: found } }
    }
    case 'comment.created': {
      if (saved.detail.deletedAt) return null
      const [comment] = await showComments(place.database, [saved])
      if (!comment) return null
      const words = shorten(stripMarkdown(showMentions(comment.text)))
      const text = `${who} commented on ${name}. ${words}`
      return { type, text, data: { issue: found, comment } }
    }
    default:
      return null
  }
}

async function writeProject(
  place: Place,
  type: MessageType,
  saved: Event,
  who: string,
): Promise<Content | null> {
  if (type === 'project.deleted') {
    const [gone] = await place.database
      .select({ id: project.id, name: project.name })
      .from(project)
      .where(eq(project.id, saved.projectId ?? ''))
    return gone ? { type, text: `${who} deleted ${gone.name}`, data: { project: gone } } : null
  }
  const found = (await readProjects(place)).find(({ id }) => id === saved.projectId)
  if (!found) return null
  const data = { project: found }
  switch (type) {
    case 'project.created':
      return { type, text: `${who} created the project ${found.name}`, data }
    case 'project.updated':
      return { type, text: `${who} changed the project ${found.name}`, data }
    case 'project.restored':
      return { type, text: `${who} brought back the project ${found.name}`, data }
    default:
      return null
  }
}

async function writeCycle(
  { database }: Place,
  type: MessageType,
  { detail }: Event,
  who: string,
): Promise<Content | null> {
  if (type !== 'cycle.started' && type !== 'cycle.finished') return null
  const [found] = await database
    .select({ cycle, teamName: team.name })
    .from(cycle)
    .innerJoin(team, eq(team.id, cycle.teamId))
    .where(eq(cycle.id, String(detail.cycleId)))
  if (!found) return null
  const did = type === 'cycle.started' ? 'started' : 'finished'
  const text = `${who} ${did} cycle ${found.cycle.number} in ${found.teamName}`
  return { type, text, data: { cycle: showCycle(found.cycle) } }
}

export async function buildMessage(place: Place, id: string, type: MessageType, saved: Event) {
  const actor = await findPerson(place, saved.actorId)
  const write = type.startsWith('project.')
    ? writeProject
    : type.startsWith('cycle.')
      ? writeCycle
      : writeIssue
  const content = await write(place, type, saved, actor?.name ?? 'Someone who left')
  if (!content) return null
  const { through, createdAt } = saved
  return { id, ...content, createdAt: createdAt.toISOString(), actor, through }
}
