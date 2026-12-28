// A note belongs to a workspace, and can sit in one of its projects.
import { and, type Database, document, eq, isNull, type Transaction } from '@tracker/database'
import { requireEveryTeam, requireProject } from '../account/access.ts'

export type DocumentPlace = { organizationId: string; projectId: string | null }
export type ChosenPlace = { projectId: string } | { organizationId: string }

export async function requirePlace(
  reader: Database | Transaction,
  chosen: ChosenPlace,
  userId: string,
): Promise<DocumentPlace> {
  if ('projectId' in chosen) {
    const { id, organizationId } = await requireProject(reader, chosen.projectId, userId)
    return { organizationId, projectId: id }
  }
  await requireEveryTeam(reader, chosen.organizationId, userId)
  return { organizationId: chosen.organizationId, projectId: null }
}

export const isInPlace = ({ organizationId, projectId }: DocumentPlace) =>
  and(
    eq(document.organizationId, organizationId),
    projectId ? eq(document.projectId, projectId) : isNull(document.projectId),
  )

export const readEventPlace = ({ organizationId, projectId }: DocumentPlace) => ({
  organizationId,
  projectId: projectId ?? undefined,
})
