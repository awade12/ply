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
import { canSeeTeam, isProjectSeen, type Viewer } from '../account/limit/team-limit.ts'

type Links = { ids: Set<string>; people: Map<string, string[] | null> }

export async function loadLinks(
  reader: Database | Transaction,
  { id: viewerId, organizationId }: Viewer,
): Promise<Links> {
  const [people, labels, projects] = await Promise.all([
    reader
      .select({ id: member.userId, teamIds: member.teamIds })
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
      .where(
        and(
          eq(project.organizationId, organizationId),
          isNull(project.deletedAt),
          isProjectSeen(viewerId),
        ),
      ),
  ])
  return {
    ids: new Set([...labels, ...projects].map(({ id }) => id)),
    people: new Map(people.map(({ id, teamIds }) => [id, teamIds])),
  }
}

export function keepLinks(
  { ids, people }: Links,
  teamId: string,
  issue: TemplateIssue,
): TemplateIssue {
  const canHold = (id: string) => people.has(id) && canSeeTeam(people.get(id) ?? null, teamId)
  const clean = <Part extends Pick<TemplateIssue, 'holderId' | 'labelIds'>>(part: Part) => ({
    ...part,
    holderId: part.holderId && canHold(part.holderId) ? part.holderId : null,
    labelIds: part.labelIds.filter((id) => ids.has(id)),
  })
  return {
    ...clean(issue),
    projectId: issue.projectId && ids.has(issue.projectId) ? issue.projectId : null,
    subIssues: issue.subIssues.map(clean),
  }
}
