import type { createTeamInput } from '@tracker/contract'
import { type Database, team } from '@tracker/database'
import { HTTPException } from 'hono/http-exception'
import type { z } from 'zod'
import { recordEvent } from '../live/record-event.ts'

export function createTeam(
  database: Database,
  actorId: string,
  input: z.output<typeof createTeamInput>,
) {
  return database.transaction(async (transaction) => {
    const [created] = await transaction.insert(team).values(input).onConflictDoNothing().returning()
    if (!created) {
      throw new HTTPException(409, { message: `Another team already uses ${input.code}` })
    }
    await recordEvent(transaction, {
      organizationId: created.organizationId,
      teamId: created.id,
      actorId,
      kind: 'team-created',
    })
    return created
  })
}
