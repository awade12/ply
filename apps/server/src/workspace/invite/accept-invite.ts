import { randomUUID } from 'node:crypto'
import { type Database, eq, invitation, member } from '@tracker/database'
import { isMember } from '../../account/access.ts'
import { recordEvent } from '../../live/record-event.ts'
import { lockMembers } from '../member/member-rules.ts'
import { findInvite } from './find-invite.ts'

export function acceptInvite(database: Database, userId: string, inviteId: string) {
  return database.transaction(async (transaction) => {
    const { organizationId } = await findInvite(transaction, inviteId, userId)
    await lockMembers(transaction, organizationId)
    const { role, teamIds, slug } = await findInvite(transaction, inviteId, userId)
    await transaction
      .update(invitation)
      .set({ status: 'accepted' })
      .where(eq(invitation.id, inviteId))
    if (!(await isMember(transaction, organizationId, userId))) {
      await transaction.insert(member).values({
        id: randomUUID(),
        organizationId,
        userId,
        role: role ?? 'member',
        teamIds,
        createdAt: new Date(),
      })
      await recordEvent(transaction, {
        organizationId,
        actorId: userId,
        kind: 'member-joined',
        detail: { userId },
      })
    }
    return { slug }
  })
}
