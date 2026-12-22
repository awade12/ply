// People leave and labels get deleted, so whatever a saved copy still points at is checked each time it's used.
import type { TemplateIssue } from '@tracker/contract'
import {
  agent,
  and,
  type Database,
  eq,
  isNotNull,
  isNull,
  label,
  member,
  or,
  project,
  type Transaction,
} from '@tracker/database'

export async function loadLinks(reader: Database | Transaction, organizationId: string) {
  const [people, labels, projects] = await Promise.all([
    reader
      .select({ id: member.userId })
      .from(member)
      .leftJoin(agent, eq(agent.userId, member.userId))
      .where(
        and(
          eq(member.organizationId, organizationId),
          or(isNull(agent.userId), isNotNull(agent.keyHash)),
        ),
      ),
    reader.select({ id: label.id }).from(label).where(eq(label.organizationId, organizationId)),
    reader
      .select({ id: project.id })
      .from(project)
      .where(and(eq(project.organizationId, organizationId), isNull(project.deletedAt))),
  ])
  return new Set([...people, ...labels, ...projects].map(({ id }) => id))
}

export function keepLinks(links: Set<string>, issue: TemplateIssue): TemplateIssue {
  const keep = (id: string | null) => (id && links.has(id) ? id : null)
  const clean = <Part extends Pick<TemplateIssue, 'holderId' | 'labelIds'>>(part: Part) => ({
    ...part,
    holderId: keep(part.holderId),
    labelIds: part.labelIds.filter((id) => links.has(id)),
  })
  return {
    ...clean(issue),
    projectId: keep(issue.projectId),
    subIssues: issue.subIssues.map(clean),
  }
}
