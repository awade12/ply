import type { createTeamInput } from '@tracker/contract'
import { type Database, team } from '@tracker/database'
import { HTTPException } from 'hono/http-exception'
import type { z } from 'zod'
import { findTeamLimit } from '../account/limit/team-limit.ts'
import { recordEvent } from '../live/record-event.ts'
import { saveTeams } from '../workspace/member/teams/change-teams.ts'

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
    const { id: teamId, organizationId } = created
    const limit = await findTeamLimit(transaction, { id: actorId, organizationId })
    if (limit) {
      await saveTeams(transaction, { organizationId, userId: actorId }, [...limit, teamId])
    }
    await recordEvent(transaction, {
      organizationId,
      teamId,
      actorId,
      kind: 'team-created',
    })
    return created
  })
}
