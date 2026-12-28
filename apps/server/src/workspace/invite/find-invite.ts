// Someone else's invite says so without naming who it is for.
import {
  and,
  type Database,
  eq,
  gt,
  invitation,
  organization,
  type Transaction,
  user,
} from '@tracker/database'
import { HTTPException } from 'hono/http-exception'

export const isPending = () =>
  and(eq(invitation.status, 'pending'), gt(invitation.expiresAt, new Date()))

export async function findInvite(
  reader: Database | Transaction,
  inviteId: string,
  readerId: string,
) {
  const [found] = await reader
    .select({
      id: invitation.id,
      email: invitation.email,
      role: invitation.role,
      teamIds: invitation.teamIds,
      organizationId: invitation.organizationId,
      workspaceName: organization.name,
      slug: organization.slug,
      inviterName: user.name,
    })
    .from(invitation)
    .innerJoin(organization, eq(organization.id, invitation.organizationId))
    .innerJoin(user, eq(user.id, invitation.inviterId))
    .where(and(eq(invitation.id, inviteId), isPending()))
  if (!found) {
    throw new HTTPException(404, { message: 'This invite no longer works. Ask for a new one.' })
  }
  const [person] = await reader
    .select({ email: user.email, isVerified: user.emailVerified })
    .from(user)
    .where(eq(user.id, readerId))
  if (!person?.isVerified || person.email.toLowerCase() !== found.email.toLowerCase()) {
    throw new HTTPException(403, {
      message: 'Sign in with the email it was sent to.',
    })
  }
  return found
}
