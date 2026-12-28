// People outside a workspace get "not found", so they can't tell that it exists.
// An API key only opens the workspace it was made in, even when its owner is in others.
import {
  and,
  cycle,
  type Database,
  document,
  eq,
  image,
  issue,
  issueFile,
  issueTemplate,
  label,
  member,
  project,
  savedView,
  type Transaction,
  team,
} from '@tracker/database'
import { HTTPException } from 'hono/http-exception'
import { isOutsideKey } from '../api-key/key-in-use.ts'
import { findTeamLimit, isProjectSeen, isTeamSeen } from './limit/team-limit.ts'

type Reader = Database | Transaction

export const notFound = () => new HTTPException(404, { message: 'Not found' })

export async function isMember(reader: Reader, organizationId: string, userId: string) {
  if (isOutsideKey(organizationId)) return false
  const [found] = await reader
    .select({ id: member.id })
    .from(member)
    .where(and(eq(member.organizationId, organizationId), eq(member.userId, userId)))
  return Boolean(found)
}

export async function requireMember(reader: Reader, organizationId: string, userId: string) {
  if (!(await isMember(reader, organizationId, userId))) throw notFound()
}

export async function requireEveryTeam(reader: Reader, organizationId: string, userId: string) {
  await requireMember(reader, organizationId, userId)
  if (await findTeamLimit(reader, { id: userId, organizationId })) throw notFound()
}

export async function requireAdmin(reader: Reader, organizationId: string, userId: string) {
  if (isOutsideKey(organizationId)) throw notFound()
  const [found] = await reader
    .select({ role: member.role })
    .from(member)
    .where(and(eq(member.organizationId, organizationId), eq(member.userId, userId)))
  if (!found) throw notFound()
  if (!['owner', 'admin'].includes(found.role)) {
    throw new HTTPException(403, { message: 'Only an owner or admin can change this' })
  }
  return found.role
}

export async function requireTeam(reader: Reader, teamId: string, userId: string) {
  const [found] = await reader
    .select()
    .from(team)
    .where(and(eq(team.id, teamId), isTeamSeen(userId)))
  if (!found || isOutsideKey(found.organizationId)) throw notFound()
  return found
}

export async function requireIssue(reader: Reader, issueId: string, userId: string) {
  const [found] = await reader.select().from(issue).where(eq(issue.id, issueId))
  if (!found || found.deletedAt) throw notFound()
  return { issue: found, team: await requireTeam(reader, found.teamId, userId) }
}

export async function requireFile(reader: Reader, fileId: string, userId: string) {
  const [found] = await reader.select().from(issueFile).where(eq(issueFile.id, fileId))
  if (!found?.issueId || !found.storedAt || found.deletedAt) throw notFound()
  return { file: found, ...(await requireIssue(reader, found.issueId, userId)) }
}

export async function requireCycle(reader: Reader, cycleId: string, userId: string) {
  const [found] = await reader.select().from(cycle).where(eq(cycle.id, cycleId))
  if (!found) throw notFound()
  return { cycle: found, team: await requireTeam(reader, found.teamId, userId) }
}

export async function requireProject(reader: Reader, projectId: string, userId: string) {
  const [found] = await reader
    .select()
    .from(project)
    .where(and(eq(project.id, projectId), isProjectSeen(userId)))
  if (!found || found.deletedAt || isOutsideKey(found.organizationId)) throw notFound()
  return found
}

export async function requireLabel(reader: Reader, labelId: string, userId: string) {
  const [found] = await reader.select().from(label).where(eq(label.id, labelId))
  if (!found) throw notFound()
  await requireMember(reader, found.organizationId, userId)
  return found
}

export async function requireView(reader: Reader, viewId: string, userId: string) {
  const [found] = await reader
    .select()
    .from(savedView)
    .where(and(eq(savedView.id, viewId), eq(savedView.userId, userId)))
  if (!found) throw notFound()
  await requireTeam(reader, found.teamId, userId)
  return found
}

export async function requireTemplate(reader: Reader, templateId: string, userId: string) {
  const [found] = await reader.select().from(issueTemplate).where(eq(issueTemplate.id, templateId))
  if (!found) throw notFound()
  return { template: found, team: await requireTeam(reader, found.teamId, userId) }
}

export async function requireDocument(reader: Reader, documentId: string, userId: string) {
  const [found] = await reader.select().from(document).where(eq(document.id, documentId))
  if (!found || found.deletedAt) throw notFound()
  if (!found.projectId) {
    await requireEveryTeam(reader, found.organizationId, userId)
    return { document: found, project: null }
  }
  return { document: found, project: await requireProject(reader, found.projectId, userId) }
}

export async function requireImage(reader: Reader, imageId: string, userId: string) {
  const [found] = await reader.select().from(image).where(eq(image.id, imageId))
  if (!found) throw notFound()
  if (found.projectId) {
    const { organizationId } = await requireProject(reader, found.projectId, userId)
    return { image: found, organizationId }
  }
  if (found.documentId) {
    const { document: holder } = await requireDocument(reader, found.documentId, userId)
    return { image: found, organizationId: holder.organizationId }
  }
  if (found.organizationId) {
    await requireMember(reader, found.organizationId, userId)
    return { image: found, organizationId: found.organizationId }
  }
  if (!found.teamId) throw notFound()
  const { organizationId } = await requireTeam(reader, found.teamId, userId)
  return { image: found, organizationId }
}
