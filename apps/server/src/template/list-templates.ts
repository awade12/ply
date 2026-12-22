import {
  asc,
  type Database,
  eq,
  issueTemplate,
  sql,
  type Transaction,
  team,
} from '@tracker/database'
import { keepLinks, loadLinks } from './keep-links.ts'

export async function listTemplates(reader: Database | Transaction, organizationId: string) {
  const [saved, links] = await Promise.all([
    reader
      .select({
        id: issueTemplate.id,
        teamId: issueTemplate.teamId,
        name: issueTemplate.name,
        issue: issueTemplate.issue,
      })
      .from(issueTemplate)
      .innerJoin(team, eq(team.id, issueTemplate.teamId))
      .where(eq(team.organizationId, organizationId))
      .orderBy(asc(sql`lower(${issueTemplate.name})`)),
    loadLinks(reader, organizationId),
  ])
  return saved.map((template) => ({ ...template, issue: keepLinks(links, template.issue) }))
}

export type Template = Awaited<ReturnType<typeof listTemplates>>[number]
