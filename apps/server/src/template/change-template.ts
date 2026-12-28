import type {
  CreateTemplateInput,
  EventKind,
  TemplateIssue,
  UpdateTemplateInput,
} from '@tracker/contract'
import {
  and,
  asc,
  type Database,
  eq,
  issue,
  issueTemplate,
  ne,
  sql,
  type Transaction,
  type team,
} from '@tracker/database'
import { HTTPException } from 'hono/http-exception'
import { requireIssue, requireTeam, requireTemplate } from '../account/access.ts'
import { requireLinks } from '../issue/change/links/require-links.ts'
import { selectIssues } from '../issue/read/select-issues.ts'
import { recordEvent } from '../live/record-event.ts'
import { copyIssue } from './copy-issue.ts'
import { keepLinks, loadLinks } from './keep-links.ts'

type Home = typeof team.$inferSelect

const shown = {
  id: issueTemplate.id,
  teamId: issueTemplate.teamId,
  name: issueTemplate.name,
  issue: issueTemplate.issue,
}

async function requireAllLinks(
  transaction: Transaction,
  actorId: string,
  home: Home,
  wanted: TemplateIssue,
) {
  await requireLinks(transaction, actorId, home, wanted)
  for (const part of wanted.subIssues) await requireLinks(transaction, actorId, home, part)
}

async function requireFreeName(transaction: Transaction, home: Home, name: string, ownId?: string) {
  const isTaken = await transaction.$count(
    issueTemplate,
    and(
      eq(issueTemplate.teamId, home.id),
      sql`lower(${issueTemplate.name}) = lower(${name})`,
      ownId ? ne(issueTemplate.id, ownId) : undefined,
    ),
  )
  if (isTaken) throw new HTTPException(409, { message: 'Another template has that name' })
}

function record(
  transaction: Transaction,
  { id: teamId, organizationId }: Home,
  actorId: string,
  kind: EventKind,
  name: string,
) {
  return recordEvent(transaction, { organizationId, teamId, actorId, kind, detail: { name } })
}

export function createTemplate(
  database: Database | Transaction,
  actorId: string,
  teamId: string,
  { name, issue: wanted }: CreateTemplateInput,
) {
  return database.transaction(async (transaction) => {
    const home = await requireTeam(transaction, teamId, actorId)
    await requireFreeName(transaction, home, name)
    await requireAllLinks(transaction, actorId, home, wanted)
    const [created] = await transaction
      .insert(issueTemplate)
      .values({ teamId, name, issue: wanted })
      .returning(shown)
    if (!created) throw new Error('The template was not saved')
    await record(transaction, home, actorId, 'template-saved', name)
    return created
  })
}

export function saveAsTemplate(
  database: Database | Transaction,
  actorId: string,
  issueId: string,
  name: string,
) {
  return database.transaction(async (transaction) => {
    const { team: home } = await requireIssue(transaction, issueId, actorId)
    const [source] = await selectIssues(transaction, null, eq(issue.id, issueId))
    const parts = await selectIssues(transaction, null, eq(issue.parentId, issueId)).orderBy(
      asc(issue.number),
    )
    if (!source) throw new Error('The issue disappeared')
    const links = await loadLinks(transaction, { id: actorId, organizationId: home.organizationId })
    const copy = keepLinks(links, home.id, copyIssue(source, parts))
    return createTemplate(transaction, actorId, home.id, { name, issue: copy })
  })
}

export function updateTemplate(
  database: Database,
  actorId: string,
  templateId: string,
  input: UpdateTemplateInput,
) {
  return database.transaction(async (transaction) => {
    const { template: before, team: home } = await requireTemplate(transaction, templateId, actorId)
    if (input.name) await requireFreeName(transaction, home, input.name, templateId)
    if (input.issue) await requireAllLinks(transaction, actorId, home, input.issue)
    const [after] = await transaction
      .update(issueTemplate)
      .set({ ...input, updatedAt: new Date() })
      .where(eq(issueTemplate.id, templateId))
      .returning(shown)
    if (!after) throw new Error('The template disappeared')
    await record(transaction, home, actorId, 'template-saved', input.name ?? before.name)
    const links = await loadLinks(transaction, { id: actorId, organizationId: home.organizationId })
    return { ...after, issue: keepLinks(links, home.id, after.issue) }
  })
}

export function deleteTemplate(database: Database, actorId: string, templateId: string) {
  return database.transaction(async (transaction) => {
    const { template, team: home } = await requireTemplate(transaction, templateId, actorId)
    await transaction.delete(issueTemplate).where(eq(issueTemplate.id, templateId))
    await record(transaction, home, actorId, 'template-deleted', template.name)
  })
}
