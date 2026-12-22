import type { UpdateLabelInput } from '@tracker/contract'
import { and, type Database, eq, label, ne, sql } from '@tracker/database'
import { HTTPException } from 'hono/http-exception'
import { requireLabel } from '../account/access.ts'
import { recordEvent } from '../live/record-event.ts'

export function updateLabel(
  database: Database,
  actorId: string,
  labelId: string,
  input: UpdateLabelInput,
) {
  return database.transaction(async (transaction) => {
    const before = await requireLabel(transaction, labelId, actorId)
    const { organizationId } = before
    const next = { name: input.name ?? before.name, color: input.color ?? before.color }
    if (next.name === before.name && next.color === before.color) return before

    const isTaken = await transaction.$count(
      label,
      and(
        eq(label.organizationId, organizationId),
        ne(label.id, labelId),
        sql`lower(${label.name}) = lower(${next.name})`,
      ),
    )
    if (isTaken) throw new HTTPException(409, { message: 'Another label has that name' })

    const [after] = await transaction
      .update(label)
      .set(next)
      .where(eq(label.id, labelId))
      .returning()
    const detail = { from: before.name, to: next.name }
    await recordEvent(transaction, { organizationId, actorId, kind: 'label-edited', detail })
    return after ?? before
  })
}

export function deleteLabel(database: Database, actorId: string, labelId: string) {
  return database.transaction(async (transaction) => {
    const { organizationId, name } = await requireLabel(transaction, labelId, actorId)
    await transaction.delete(label).where(eq(label.id, labelId))
    const detail = { name }
    await recordEvent(transaction, { organizationId, actorId, kind: 'label-deleted', detail })
    return { id: labelId }
  })
}
