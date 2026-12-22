// The lock makes changes to one workspace's members wait for each other, so it can't end up without an owner.
import type { MemberRole } from '@tracker/contract'
import { agent, and, eq, isNull, member, organization, type Transaction } from '@tracker/database'
import { HTTPException } from 'hono/http-exception'
import { notFound, requireAdmin } from '../../account/access.ts'

export const refuse = (message: string) => new HTTPException(422, { message })

export function lockMembers(transaction: Transaction, organizationId: string) {
  return transaction
    .select({ name: organization.name })
    .from(organization)
    .where(eq(organization.id, organizationId))
    .for('no key update')
}

export async function requireRoleAbove(
  transaction: Transaction,
  organizationId: string,
  actorId: string,
  role: string,
) {
  const actorRole = await requireAdmin(transaction, organizationId, actorId)
  if (role === ('owner' satisfies MemberRole) && actorRole !== 'owner') {
    throw new HTTPException(403, { message: 'Only an owner can do this for owners' })
  }
}

export async function findPerson(transaction: Transaction, organizationId: string, userId: string) {
  const [found] = await transaction
    .select({ id: member.id, role: member.role })
    .from(member)
    .leftJoin(agent, eq(agent.userId, member.userId))
    .where(
      and(
        eq(member.organizationId, organizationId),
        eq(member.userId, userId),
        isNull(agent.userId),
      ),
    )
  if (!found) throw notFound()
  return found
}
