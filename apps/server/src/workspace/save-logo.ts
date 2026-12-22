import { type Database, eq, image, type Transaction } from '@tracker/database'
import { requireAdmin } from '../account/access.ts'
import { recordEvent } from '../live/record-event.ts'

type Bytes = typeof image.$inferInsert.bytes

function replaceLogo(
  database: Database,
  actorId: string,
  organizationId: string,
  addNew?: (transaction: Transaction) => Promise<unknown>,
) {
  return database.transaction(async (transaction) => {
    await requireAdmin(transaction, organizationId, actorId)
    await transaction.delete(image).where(eq(image.organizationId, organizationId))
    await addNew?.(transaction)
    await recordEvent(transaction, { organizationId, actorId, kind: 'workspace-edited' })
  })
}

export const saveLogo = (
  database: Database,
  uploaderId: string,
  organizationId: string,
  bytes: Bytes,
) =>
  replaceLogo(database, uploaderId, organizationId, (transaction) =>
    transaction.insert(image).values({ organizationId, uploaderId, type: 'image/png', bytes }),
  )

export const removeLogo = (database: Database, actorId: string, organizationId: string) =>
  replaceLogo(database, actorId, organizationId)
