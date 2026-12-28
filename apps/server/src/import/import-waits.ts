// This runs after every issue has arrived, because an issue can wait on one in another team.
import type { ImportWaitsInput } from '@tracker/contract'
import { and, type Database, eq, inArray, isNull, issue, issueWait, team } from '@tracker/database'
import { HTTPException } from 'hono/http-exception'
import { requireMember } from '../account/access.ts'
import { isTeamSeen } from '../account/limit/team-limit.ts'
import { addWaits } from '../issue/wait/replace-waits.ts'
import { announceChange } from '../live/record-event.ts'

export function importWaits(
  database: Database,
  actorId: string,
  organizationId: string,
  { teamIds, waits }: ImportWaitsInput,
) {
  return database.transaction(async (transaction) => {
    await requireMember(transaction, organizationId, actorId)
    const keys = waits.flatMap(({ key, waitsOnKey }) => [key, waitsOnKey])
    const found = await transaction
      .select({ id: issue.id, key: issue.importedFrom })
      .from(issue)
      .innerJoin(team, eq(team.id, issue.teamId))
      .where(
        and(
          eq(team.organizationId, organizationId),
          isTeamSeen(actorId),
          inArray(team.id, teamIds),
          inArray(issue.importedFrom, keys),
          isNull(issue.deletedAt),
        ),
      )
    const ids = new Map(found.map(({ id, key }) => [key, id]))
    const saved = await transaction
      .select()
      .from(issueWait)
      .where(
        inArray(
          issueWait.issueId,
          found.map(({ id }) => id),
        ),
      )
    const known = new Set(saved.map(({ issueId, waitsOnId }) => `${issueId} ${waitsOnId}`))
    let addedCount = 0
    for (const { key, waitsOnKey } of waits) {
      const id = ids.get(key)
      const waitsOnId = ids.get(waitsOnKey)
      if (!id || !waitsOnId || known.has(`${id} ${waitsOnId}`)) continue
      known.add(`${id} ${waitsOnId}`)
      try {
        await addWaits(transaction, actorId, { id, organizationId }, [waitsOnId])
        addedCount += 1
      } catch (error) {
        const isCircle = error instanceof HTTPException && error.status === 422
        if (!isCircle) throw error
      }
    }
    if (addedCount > 0) {
      await announceChange(transaction, { organizationId, kind: 'issue-imported' })
    }
    return { addedCount }
  })
}
