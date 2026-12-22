import type { UpdateWorkspaceInput } from '@tracker/contract'
import { type Database, eq, organization } from '@tracker/database'
import { requireAdmin } from '../account/access.ts'
import { recordEvent } from '../live/record-event.ts'

export function changeWorkspace(
  database: Database,
  actorId: string,
  organizationId: string,
  input: UpdateWorkspaceInput,
) {
  return database.transaction(async (transaction) => {
    await requireAdmin(transaction, organizationId, actorId)
    await transaction.update(organization).set(input).where(eq(organization.id, organizationId))
    await recordEvent(transaction, { organizationId, actorId, kind: 'workspace-edited' })
  })
}
