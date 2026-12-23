import {
  connectDatabase,
  cycle,
  document,
  event,
  issue,
  issueLabel,
  issueWait,
  label,
  member,
  organization,
  project,
  type Transaction,
  team,
  user,
} from '@tracker/database'
import { issues, labels, notes, people, projectDocs } from './sample.ts'

const dayMilliseconds = 86_400_000
const organizationId = 'harbour'
const stuckAfterDays = 5
const cycleDays = { before: 4, after: 9 }

const daysFromNow = (days: number) => new Date(Date.now() + days * dayMilliseconds)
const readDate = (moment: Date) => moment.toISOString().slice(0, 10)

export async function addSampleWork(databaseUrl: string) {
  const { connection, database } = connectDatabase(databaseUrl, 1)
  try {
    await database.transaction(async (transaction) => {
      const existing = await transaction.select({ id: user.id }).from(user).limit(1)
      if (existing.length > 0) return
      await addTeam(transaction)
      await addWork(transaction)
    })
  } finally {
    await connection.end()
  }
}

async function addTeam(transaction: Transaction) {
  const createdAt = daysFromNow(-30)
  await transaction
    .insert(organization)
    .values({ id: organizationId, name: 'Harbour Bikes', slug: 'harbour', createdAt })
  for (const [id, name] of Object.entries(people)) {
    await transaction
      .insert(user)
      .values({ id, name, email: `${id}@example.com`, emailVerified: true })
    await transaction.insert(member).values({
      id,
      organizationId,
      userId: id,
      role: id === 'sana' ? 'owner' : 'member',
      createdAt,
    })
  }
}

async function addWork(transaction: Transaction) {
  const teamId = crypto.randomUUID()
  const cycleId = crypto.randomUUID()
  const projectIds = { pay: crypto.randomUUID(), docks: crypto.randomUUID() }

  await transaction.insert(team).values({
    id: teamId,
    organizationId,
    name: 'App',
    code: 'APP',
    issueCount: issues.length,
    cycleCount: 1,
    stuckAfterDays,
  })
  await transaction.insert(cycle).values({
    id: cycleId,
    teamId,
    number: 1,
    startsOn: readDate(daysFromNow(-cycleDays.before)),
    endsOn: readDate(daysFromNow(cycleDays.after)),
  })
  await transaction.insert(project).values([
    {
      id: projectIds.pay,
      organizationId,
      name: 'Pay and ride',
      summary: 'Let anyone unlock a bike with a bank card, without making an account first.',
      status: 'in-progress',
      leadId: 'imogen',
      dueOn: readDate(daysFromNow(40)),
    },
    {
      id: projectIds.docks,
      organizationId,
      name: 'Better docks',
      summary: 'Help riders find a dock with a free space.',
      color: 'blue',
      leadId: 'theo',
    },
  ])

  const madeLabels = await transaction
    .insert(label)
    .values(labels.map((fields) => ({ ...fields, organizationId })))
    .returning()
  const issueIds = new Map(issues.map(({ title }) => [title, crypto.randomUUID()]))

  for (const [index, sample] of issues.entries()) {
    const { holder, passer, project: projectKey, isInCycle, daysHeld = 0, ...rest } = sample
    const { labels: labelNames = [], dueInDays, parentTitle, waitsOnTitle: _, ...fields } = rest
    const number = index + 1
    const heldSince = daysFromNow(-daysHeld)
    const id = issueIds.get(fields.title)
    const passerId = holder ? (passer ?? holder) : null
    const place = { organizationId, teamId, issueId: id }
    await transaction.insert(issue).values({
      ...fields,
      id,
      teamId,
      number,
      position: -number,
      holderId: holder,
      passerId,
      heldSince: holder ? heldSince : null,
      projectId: projectKey && projectIds[projectKey],
      cycleId: isInCycle ? cycleId : null,
      parentId: parentTitle && issueIds.get(parentTitle),
      dueOn: dueInDays === undefined ? null : readDate(daysFromNow(dueInDays)),
      finishedAt: fields.status === 'done' ? daysFromNow(-1) : null,
      creatorId: passerId ?? 'imogen',
      createdAt: daysFromNow(-daysHeld - 2),
    })
    const chosen = madeLabels.filter(({ name }) => labelNames.some((wanted) => wanted === name))
    if (id && chosen.length > 0) {
      await transaction
        .insert(issueLabel)
        .values(chosen.map(({ id: labelId }) => ({ issueId: id, labelId })))
    }
    await transaction.insert(event).values({
      ...place,
      actorId: passerId ?? 'imogen',
      kind: 'issue-created',
      createdAt: daysFromNow(-daysHeld - 2),
    })
    if (passer) {
      await transaction.insert(event).values({
        ...place,
        actorId: passer,
        kind: 'issue-passed',
        detail: { to: holder, nextStep: fields.nextStep },
        createdAt: heldSince,
      })
    }
  }

  for (const { title, waitsOnTitle } of issues) {
    const issueId = issueIds.get(title)
    const waitsOnId = waitsOnTitle && issueIds.get(waitsOnTitle)
    if (issueId && waitsOnId) await transaction.insert(issueWait).values({ issueId, waitsOnId })
  }

  const written = { organizationId, creatorId: 'imogen', editorId: 'imogen' }
  for (const { lines, project, ...fields } of projectDocs) {
    await transaction.insert(document).values({
      ...fields,
      ...written,
      projectId: projectIds[project],
      content: writeParagraphs(lines),
    })
  }

  const noteIds = new Map<string, string>()
  for (const [position, { lines, inside, title, icon }] of notes.entries()) {
    const id = crypto.randomUUID()
    noteIds.set(title, id)
    await transaction.insert(document).values({
      ...written,
      id,
      title,
      icon,
      position,
      parentId: inside && noteIds.get(inside),
      content: writeParagraphs(lines),
    })
  }
}

const writeParagraphs = (lines: readonly string[]) => ({
  type: 'doc',
  content: lines.map((text) => ({ type: 'paragraph', content: [{ type: 'text', text }] })),
})
