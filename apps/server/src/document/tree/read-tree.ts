import {
  and,
  asc,
  type Database,
  document,
  eq,
  isNull,
  ne,
  organization,
  sql,
  type Transaction,
} from '@tracker/database'
import { z } from 'zod'

const rows = z.array(z.object({ id: z.string() }))

export async function listInside(reader: Database | Transaction, documentId: string) {
  const found = await reader.execute(sql`
    with recursive inside as (
      select id from document where parent_id = ${documentId} and deleted_at is null
      union
      select child.id from document child
      join inside on child.parent_id = inside.id
      where child.deleted_at is null
    )
    select id from inside`)
  return rows.parse([...found]).map(({ id }) => id)
}

export const isUnder = (organizationId: string, parentId: string | null) =>
  and(
    eq(document.organizationId, organizationId),
    isNull(document.projectId),
    isNull(document.deletedAt),
    parentId ? eq(document.parentId, parentId) : isNull(document.parentId),
  )

export const listBeside = (
  reader: Database | Transaction,
  organizationId: string,
  parentId: string | null,
  documentId: string,
) =>
  reader
    .select({ id: document.id, position: document.position })
    .from(document)
    .where(and(isUnder(organizationId, parentId), ne(document.id, documentId)))
    .orderBy(asc(document.position), asc(document.createdAt))

export const lockTree = (transaction: Transaction, organizationId: string) =>
  transaction
    .select({ id: organization.id })
    .from(organization)
    .where(eq(organization.id, organizationId))
    .for('no key update')
