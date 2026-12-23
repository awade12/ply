// Starting a cycle also updates the team row, so a cycle can't start while cycles are being turned off.
import type { UpdateTeamInput } from '@tracker/contract'
import { and, cycle, type Database, eq, isNull, team } from '@tracker/database'
import { HTTPException } from 'hono/http-exception'
import { requireAdmin, requireTeam } from '../account/access.ts'
import { recordEvent } from '../live/record-event.ts'
import { nameRoadmap, requireFreeName } from '../roadmap/name-roadmap.ts'

export function changeTeam(
  database: Database,
  actorId: string,
  teamId: string,
  input: UpdateTeamInput,
) {
  return database.transaction(async (transaction) => {
    const { organizationId } = await requireTeam(transaction, teamId, actorId)
    if (Object.keys(input).length === 0) return
    const { isRoadmapPublic, roadmapName } = input
    if (isRoadmapPublic || roadmapName) await requireAdmin(transaction, organizationId, actorId)
    if (roadmapName) await requireFreeName(transaction, teamId, roadmapName)
    await transaction.update(team).set(input).where(eq(team.id, teamId))
    if (isRoadmapPublic) await nameRoadmap(transaction, teamId)
    if (input.hasCycles === false) {
      const isRunning = and(eq(cycle.teamId, teamId), isNull(cycle.finishedAt))
      if (await transaction.$count(cycle, isRunning)) {
        throw new HTTPException(409, { message: 'Finish the cycle that is running first' })
      }
    }
    await recordEvent(transaction, { organizationId, teamId, actorId, kind: 'team-edited' })
  })
}
