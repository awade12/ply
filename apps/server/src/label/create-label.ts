// Someone else may have just made a label with this name. Then theirs is used instead of failing.
import type { CreateLabelInput } from '@tracker/contract'
import { and, type Database, eq, label, sql, type Transaction } from '@tracker/database'
import { requireMember } from '../account/access.ts'
import { recordEvent } from '../live/record-event.ts'

export function createLabel(
  database: Database | Transaction,
  actorId: string,
  organizationId: string,
  input: CreateLabelInput,
) {
  return database.transaction(async (transaction) => {
    await requireMember(transaction, organizationId, actorId)
    const [created] = await transaction
      .insert(label)
      .values({ ...input, organizationId })
      .onConflictDoNothing()
      .returning()
    if (created) {
      const detail = { name: created.name }
      await recordEvent(transaction, { organizationId, actorId, kind: 'label-created', detail })
      return created
    }
    const hasSameName = sql`lower(${label.name}) = lower(${input.name})`
    const [existing] = await transaction
      .select()
      .from(label)
      .where(and(eq(label.organizationId, organizationId), hasSameName))
    if (!existing) throw new Error('The label was not saved')
    return existing
  })
}
