import {
  and,
  asc,
  type Database,
  eq,
  issueTemplate,
  sql,
  type Transaction,
  team,
} from '@tracker/database'
import { isTeamSeen, type Viewer } from '../account/limit/team-limit.ts'
import { keepLinks, loadLinks } from './keep-links.ts'

export async function listTemplates(reader: Database | Transaction, viewer: Viewer) {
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
      .where(and(eq(team.organizationId, viewer.organizationId), isTeamSeen(viewer.id)))
      .orderBy(asc(sql`lower(${issueTemplate.name})`)),
    loadLinks(reader, viewer),
  ])
  return saved.map((template) => ({
    ...template,
    issue: keepLinks(links, template.teamId, template.issue),
  }))
}

export type Template = Awaited<ReturnType<typeof listTemplates>>[number]
