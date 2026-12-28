// Inviting the same address again renews its invite, so the first link keeps working.
import { randomUUID } from 'node:crypto'
import type { SendInviteInput } from '@tracker/contract'
import { and, type Database, desc, eq, invitation, member, user } from '@tracker/database'
import { notFound, requireAdmin, requireMember } from '../../account/access.ts'
import { recordEvent } from '../../live/record-event.ts'
import { lockMembers, refuse, requireRoleAbove } from '../member/member-rules.ts'
import { requireOwnTeams } from '../member/teams/change-teams.ts'
import { isPending } from './find-invite.ts'

const inviteDays = 7
const dayMilliseconds = 86_400_000

export async function listInvites(database: Database, actorId: string, organizationId: string) {
  await requireAdmin(database, organizationId, actorId)
  return database
    .select({
      id: invitation.id,
      email: invitation.email,
      role: invitation.role,
      teamIds: invitation.teamIds,
      expiresAt: invitation.expiresAt,
    })
    .from(invitation)
    .where(and(eq(invitation.organizationId, organizationId), isPending()))
    .orderBy(desc(invitation.createdAt))
}

export function saveInvite(
  database: Database,
  actorId: string,
  organizationId: string,
  { email, role, teamIds: chosen }: SendInviteInput,
) {
  return database.transaction(async (transaction) => {
    await requireMember(transaction, organizationId, actorId)
    const [workspace] = await lockMembers(transaction, organizationId)
    await requireRoleAbove(transaction, organizationId, actorId, role)
    if (!workspace) throw notFound()
    const [already] = await transaction
      .select({ id: member.id })
      .from(member)
      .innerJoin(user, eq(user.id, member.userId))
      .where(and(eq(member.organizationId, organizationId), eq(user.email, email)))
    if (already) throw refuse('They are already here')

    const teamIds = role === 'member' ? chosen : null
    await requireOwnTeams(transaction, organizationId, teamIds)
    const values = { role, teamIds, inviterId: actorId, expiresAt: findExpiry() }
    const [renewed] = await transaction
      .update(invitation)
      .set(values)
      .where(
        and(
          eq(invitation.organizationId, organizationId),
          eq(invitation.email, email),
          eq(invitation.status, 'pending'),
        ),
      )
      .returning({ id: invitation.id })
    const id = renewed?.id ?? randomUUID()
    if (!renewed) {
      await transaction.insert(invitation).values({ id, organizationId, email, ...values })
    }
    await recordEvent(transaction, { organizationId, actorId, kind: 'invite-changed' })
    return { id, workspaceName: workspace.name }
  })
}

const findExpiry = () => new Date(Date.now() + inviteDays * dayMilliseconds)

export function cancelInvite(
  database: Database,
  actorId: string,
  organizationId: string,
  inviteId: string,
) {
  return database.transaction(async (transaction) => {
    await requireAdmin(transaction, organizationId, actorId)
    const canceled = await transaction
      .update(invitation)
      .set({ status: 'canceled' })
      .where(
        and(
          eq(invitation.id, inviteId),
          eq(invitation.organizationId, organizationId),
          eq(invitation.status, 'pending'),
        ),
      )
      .returning({ id: invitation.id })
    if (canceled.length === 0) throw notFound()
    await recordEvent(transaction, { organizationId, actorId, kind: 'invite-changed' })
  })
}
