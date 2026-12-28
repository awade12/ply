// Work goes back to nobody, and issues that repeat go on in the name of whoever took the person's access.
import { and, eq, inArray, isNull, issue, ne, not, type Transaction, team } from '@tracker/database'
import { passIssue } from '../../../issue/change/pass-issue.ts'
import { handOverRepeats } from '../../../issue/repeat/hand-over-repeats.ts'

type Leaving = { actorId: string; organizationId: string; userId: string; keptTeamIds?: string[] }

export async function letGo(transaction: Transaction, leaving: Leaving) {
  const { actorId, organizationId, userId, keptTeamIds = [] } = leaving
  const held = await transaction
    .select({ id: issue.id, nextStep: issue.nextStep })
    .from(issue)
    .innerJoin(team, eq(team.id, issue.teamId))
    .where(
      and(
        eq(team.organizationId, organizationId),
        not(inArray(team.id, keptTeamIds)),
        eq(issue.holderId, userId),
        ne(issue.status, 'done'),
        isNull(issue.deletedAt),
      ),
    )
  for (const { id, nextStep } of held) {
    await passIssue(transaction, actorId, id, { holderId: null, nextStep: nextStep ?? undefined })
  }
  await handOverRepeats(transaction, { ...leaving, holderId: null })
  return held.length
}
