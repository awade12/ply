// An issue that is already here is left as it is, so an import that stopped halfway can be run again.
// Nobody is told about their new moves, because hundreds can arrive at once.
import { randomUUID } from 'node:crypto'
import { type ImportIssuesInput, projectColors } from '@tracker/contract'
import {
  agent,
  and,
  type Database,
  eq,
  inArray,
  isNull,
  issue,
  issueLabel,
  member,
  project,
  type Transaction,
  team,
} from '@tracker/database'
import { HTTPException } from 'hono/http-exception'
import { requireTeam } from '../account/access.ts'
import { canSeeTeam, isProjectSeen } from '../account/limit/team-limit.ts'
import { createLabel } from '../label/create-label.ts'
import { recordManyEvents } from '../live/record-event.ts'
import { createProject } from '../project/change-project.ts'
import { numberIssues } from './number-issues.ts'

type Place = { organizationId: string; actorId: string }

const chooseColor = (index: number) => projectColors[index % projectColors.length] ?? 'blue'

async function requirePeople(
  transaction: Transaction,
  { id: teamId, organizationId }: { id: string; organizationId: string },
  { issues }: ImportIssuesInput,
) {
  const wanted = new Set(issues.flatMap(({ holderId, creatorId }) => [holderId, creatorId]))
  wanted.delete(null)
  const people = await transaction
    .select({
      id: member.userId,
      agentId: agent.userId,
      keyHash: agent.keyHash,
      teamIds: member.teamIds,
    })
    .from(member)
    .leftJoin(agent, eq(agent.userId, member.userId))
    .where(eq(member.organizationId, organizationId))
  for (const { id, agentId, keyHash, teamIds } of people) {
    if ((!agentId || keyHash) && canSeeTeam(teamIds, teamId)) wanted.delete(id)
  }
  if (wanted.size > 0) {
    throw new HTTPException(422, { message: 'Someone you chose can’t see this team' })
  }
}

async function findProjects(
  transaction: Transaction,
  { organizationId, actorId }: Place,
  wanted: ImportIssuesInput['projects'],
) {
  const saved = await transaction
    .select({ id: project.id, name: project.name })
    .from(project)
    .where(
      and(
        eq(project.organizationId, organizationId),
        isNull(project.deletedAt),
        isProjectSeen(actorId),
      ),
    )
  const ids = new Map(saved.map(({ id, name }) => [name.toLowerCase(), id]))
  for (const { name, status } of wanted) {
    if (ids.has(name.toLowerCase())) continue
    const input = { name, status, color: chooseColor(ids.size) }
    const created = await createProject(transaction, actorId, organizationId, input)
    ids.set(name.toLowerCase(), created.id)
  }
  return ids
}

async function findLabels(
  transaction: Transaction,
  { organizationId, actorId }: Place,
  names: string[],
) {
  const ids = new Map<string, string>()
  for (const name of names) {
    if (ids.has(name.toLowerCase())) continue
    const input = { name, color: chooseColor(ids.size) }
    const { id } = await createLabel(transaction, actorId, organizationId, input)
    ids.set(name.toLowerCase(), id)
  }
  return ids
}

export function importIssues(
  database: Database,
  actorId: string,
  teamId: string,
  input: ImportIssuesInput,
) {
  return database.transaction(async (transaction) => {
    const { organizationId } = await requireTeam(transaction, teamId, actorId)
    const place = { organizationId, actorId }
    await requirePeople(transaction, { id: teamId, organizationId }, input)
    const [home] = await transaction.select().from(team).where(eq(team.id, teamId)).for('update')
    if (!home) throw new Error('The team disappeared')

    const keys = input.issues.flatMap(({ key, parentKey }) => (parentKey ? [key, parentKey] : key))
    const saved = await transaction
      .select({ id: issue.id, key: issue.importedFrom, parentId: issue.parentId })
      .from(issue)
      .where(
        and(eq(issue.teamId, teamId), inArray(issue.importedFrom, keys), isNull(issue.deletedAt)),
      )
      .for('share')
    const known = new Map(saved.map(({ key, ...found }) => [key, found]))
    const unique = [...new Map(input.issues.map((item) => [item.key, item])).values()]
    const fresh = unique.filter(({ key }) => !known.has(key))
    const skippedCount = input.issues.length - fresh.length
    if (fresh.length === 0) return { createdKeys: [], skippedCount }

    const newIds = new Map(fresh.map(({ key }) => [key, randomUUID()]))
    for (const { key, parentKey } of fresh) {
      const id = newIds.get(key)
      if (id && !parentKey) known.set(key, { id, parentId: null })
    }
    const usedProjects = new Set(fresh.map(({ projectName }) => projectName))
    const projectIds = await findProjects(
      transaction,
      place,
      input.projects.filter(({ name }) => usedProjects.has(name)),
    )
    const labelIds = await findLabels(
      transaction,
      place,
      fresh.flatMap(({ labelNames }) => labelNames),
    )

    const createdKeys = fresh.map(({ key }) => key)
    const { numbers, last } = await numberIssues(transaction, home, createdKeys)
    const now = new Date()
    const rows = fresh.map((item) => {
      const { key, parentKey, projectName, labelNames, createdAt, finishedAt, ...values } = item
      const parent = parentKey ? known.get(parentKey) : undefined
      const number = numbers.get(key) ?? 0
      const names = labelNames.map((name) => labelIds.get(name.toLowerCase()) ?? [])
      return {
        labels: [...new Set(names.flat())],
        values: {
          ...values,
          id: newIds.get(key) ?? randomUUID(),
          teamId,
          number,
          position: -number,
          importedFrom: key,
          parentId: parent?.parentId ?? parent?.id ?? null,
          projectId: projectIds.get(projectName?.toLowerCase() ?? '') ?? null,
          heldSince: values.holderId ? now : null,
          createdAt: createdAt ? new Date(createdAt) : now,
          finishedAt: values.status === 'done' ? new Date(finishedAt ?? now) : null,
        },
      }
    })
    await transaction.insert(issue).values(rows.map(({ values }) => values))
    const chosen = rows.flatMap(({ labels, values }) =>
      labels.map((labelId) => ({ issueId: values.id, labelId })),
    )
    if (chosen.length > 0) await transaction.insert(issueLabel).values(chosen)
    await transaction.update(team).set({ issueCount: last }).where(eq(team.id, teamId))

    await recordManyEvents(
      transaction,
      { organizationId, teamId, actorId, kind: 'issue-imported' },
      rows.map(({ values }) => ({ issueId: values.id, detail: { from: values.importedFrom } })),
    )
    return { createdKeys, skippedCount }
  })
}
