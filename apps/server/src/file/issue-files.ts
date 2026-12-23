// A row comes first and counts only once the bytes have arrived, so storage never holds a file nobody knows about.

import type { EventKind } from '@tracker/contract'
import {
  and,
  asc,
  type Database,
  eq,
  gt,
  isNotNull,
  isNull,
  issue,
  issueFile,
  type Transaction,
} from '@tracker/database'
import { HTTPException } from 'hono/http-exception'
import { notFound, requireFile, requireIssue } from '../account/access.ts'
import { recordEvent } from '../live/record-event.ts'
import type { Services } from '../services.ts'
import { findUndoTime } from './purge-files.ts'
import { findFileType } from './send-file.ts'
import type { FileBody, Storage } from './storage.ts'

export type NewFile = { name: string; type: string; size: number; body: FileBody }

type FileServices = Pick<Services, 'database' | 'storage'>
type Found = { id: string; name: string; issueId: string }

export function requireStorage(storage: Storage | null) {
  if (storage) return storage
  throw new HTTPException(422, { message: 'This Ply has no place to keep files yet' })
}

export const listFiles = (reader: Database | Transaction, issueId: string) =>
  reader
    .select({
      id: issueFile.id,
      name: issueFile.name,
      type: issueFile.type,
      size: issueFile.size,
      uploaderId: issueFile.uploaderId,
      createdAt: issueFile.createdAt,
    })
    .from(issueFile)
    .where(
      and(
        eq(issueFile.issueId, issueId),
        isNotNull(issueFile.storedAt),
        isNull(issueFile.deletedAt),
      ),
    )
    .orderBy(asc(issueFile.createdAt), asc(issueFile.id))

async function recordFile(
  transaction: Transaction,
  actorId: string,
  { id, name, issueId }: Found,
  kind: EventKind,
) {
  const { team } = await requireIssue(transaction, issueId, actorId)
  await transaction.update(issue).set({ updatedAt: new Date() }).where(eq(issue.id, issueId))
  const place = { organizationId: team.organizationId, teamId: team.id, issueId, actorId }
  await recordEvent(transaction, { ...place, kind, detail: { fileId: id, name } })
}

export async function addFile(
  { database, storage: found }: FileServices,
  actorId: string,
  issueId: string,
  { name, type, size, body }: NewFile,
) {
  const storage = requireStorage(found)
  await requireIssue(database, issueId, actorId)
  const [created] = await database
    .insert(issueFile)
    .values({ issueId, name, type: findFileType(name, type), size, uploaderId: actorId })
    .returning({ id: issueFile.id })
  if (!created) throw new Error('The file was not saved')
  await storage.save(created.id, body, size)
  await database.transaction(async (transaction) => {
    await transaction
      .update(issueFile)
      .set({ storedAt: new Date() })
      .where(eq(issueFile.id, created.id))
    await recordFile(transaction, actorId, { id: created.id, name, issueId }, 'file-added')
  })
  return created
}

export function removeFile(database: Database, actorId: string, fileId: string) {
  return database.transaction(async (transaction) => {
    const { file, issue: holder } = await requireFile(transaction, fileId, actorId)
    const removed = await transaction
      .update(issueFile)
      .set({ deletedAt: new Date() })
      .where(and(eq(issueFile.id, fileId), isNull(issueFile.deletedAt)))
      .returning({ id: issueFile.id })
    if (removed.length === 0) throw notFound()
    await recordFile(transaction, actorId, { ...file, issueId: holder.id }, 'file-removed')
  })
}

export function restoreFile(database: Database, actorId: string, fileId: string) {
  return database.transaction(async (transaction) => {
    const [restored] = await transaction
      .update(issueFile)
      .set({ deletedAt: null })
      .where(and(eq(issueFile.id, fileId), gt(issueFile.deletedAt, findUndoTime())))
      .returning()
    if (!restored?.issueId) throw notFound()
    const { issueId } = restored
    await recordFile(transaction, actorId, { ...restored, issueId }, 'file-restored')
  })
}
