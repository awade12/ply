// Issues keep coming back after the person who set them up has left, in the name of whoever let them go.
import { and, eq, inArray, issue, issueRepeat, type Transaction, team } from '@tracker/database'

type Leaving = {
  organizationId: string
  actorId: string
  userId: string
  holderId: string | null
}

export async function handOverRepeats(
  transaction: Transaction,
  { organizationId, actorId, userId, holderId }: Leaving,
) {
  const here = transaction
    .select({ id: issue.id })
    .from(issue)
    .innerJoin(team, eq(team.id, issue.teamId))
    .where(eq(team.organizationId, organizationId))
  const isHere = inArray(issueRepeat.issueId, here)
  await transaction
    .update(issueRepeat)
    .set({ ownerId: actorId })
    .where(and(eq(issueRepeat.ownerId, userId), isHere))
  await transaction
    .update(issueRepeat)
    .set({ holderId })
    .where(and(eq(issueRepeat.holderId, userId), isHere))
}
