import type { MemberRole } from '@tracker/contract'
import { and, type Database, eq, member } from '@tracker/database'
import { requireMember } from '../../account/access.ts'
import { recordEvent } from '../../live/record-event.ts'
import { findPerson, lockMembers, refuse, requireRoleAbove } from './member-rules.ts'
import { saveTeams } from './teams/change-teams.ts'

export function changeRole(
  database: Database,
  actorId: string,
  organizationId: string,
  userId: string,
  role: MemberRole,
) {
  return database.transaction(async (transaction) => {
    await requireMember(transaction, organizationId, actorId)
    await lockMembers(transaction, organizationId)
    await requireRoleAbove(transaction, organizationId, actorId, role)
    const before = await findPerson(transaction, organizationId, userId)
    await requireRoleAbove(transaction, organizationId, actorId, before.role)
    if (before.role === role) return
    if (before.role === 'owner') {
      const isOwner = and(eq(member.organizationId, organizationId), eq(member.role, 'owner'))
      if ((await transaction.$count(member, isOwner)) === 1) {
        throw refuse('Make someone else an owner first')
      }
    }
    await transaction.update(member).set({ role }).where(eq(member.id, before.id))
    if (role !== 'member') await saveTeams(transaction, { organizationId, userId }, null)
    await recordEvent(transaction, {
      organizationId,
      actorId,
      kind: 'member-changed',
      detail: { userId, from: before.role, to: role },
    })
  })
}
