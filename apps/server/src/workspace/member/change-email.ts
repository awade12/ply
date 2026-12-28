// Nothing changes until the link sent to the new address is opened, so a typo locks nobody out.
// Someone who is also in another workspace changes it themselves, because their account opens both.
// An address that has an account gets the same answer, so nobody can find out who has one.
import { and, type Database, eq, member, ne, organization, user } from '@tracker/database'
import { createEmailVerificationToken } from 'better-auth/api'
import { HTTPException } from 'hono/http-exception'
import { requireMember } from '../../account/access.ts'
import { canSendEmail } from '../../account/email/send-email.ts'
import type { Services } from '../../services.ts'
import { findPerson, refuse, requireRoleAbove } from './member-rules.ts'

type Actor = { id: string; name: string }
type Person = { organizationId: string; userId: string }

const linkSeconds = 3600

function loadChange(database: Database, actorId: string, person: Person, email: string) {
  const { organizationId, userId } = person
  return database.transaction(async (transaction) => {
    await requireMember(transaction, organizationId, actorId)
    const { role } = await findPerson(transaction, organizationId, userId)
    await requireRoleAbove(transaction, organizationId, actorId, role)
    if (userId === actorId) throw refuse('Change your own email under Profile')
    const isElsewhere = and(eq(member.userId, userId), ne(member.organizationId, organizationId))
    if ((await transaction.$count(member, isElsewhere)) > 0) {
      throw refuse('They use another workspace too, so only they can change it, under Profile')
    }
    const [found] = await transaction
      .select({ oldEmail: user.email, workspaceName: organization.name })
      .from(member)
      .innerJoin(user, eq(user.id, member.userId))
      .innerJoin(organization, eq(organization.id, member.organizationId))
      .where(and(eq(member.userId, userId), eq(member.organizationId, organizationId)))
    if (!found) throw refuse('They are not here anymore')
    if (found.oldEmail.toLowerCase() === email) throw refuse('That is already their email')
    return { ...found, isTaken: (await transaction.$count(user, eq(user.email, email))) > 0 }
  })
}

export async function changeEmail(
  { database, environment, sendEmail }: Services,
  actor: Actor,
  person: Person,
  email: string,
) {
  const { oldEmail, workspaceName, isTaken } = await loadChange(database, actor.id, person, email)
  const token = await createEmailVerificationToken(
    environment.AUTH_SECRET,
    oldEmail,
    email,
    linkSeconds,
    { requestType: 'change-email-verification', userId: person.userId },
  )
  const link = new URL('/api/auth/verify-email', environment.APP_URL)
  link.search = new URLSearchParams({ token, callbackURL: '/' }).toString()
  const asked = `${actor.name} from ${workspaceName}`
  const text = isTaken
    ? `${asked} wants to use this address for someone's account on Ply, but it already has an account. Nothing has changed.`
    : `${asked} wants to change the email you use for Ply to this one. Open this link to agree:\n${link.href}\n\nIt works for 1 hour. After that, sign in with this address. If you don't know them, don't open it.`
  try {
    await sendEmail({ to: email, subject: 'Confirm your new email for Ply', text })
  } catch (error) {
    console.error('A new email was not confirmed', error)
    throw new HTTPException(502, { message: 'The email could not be sent. Try again in a moment.' })
  }
  await sendEmail({
    to: oldEmail,
    subject: 'Your email for Ply is about to change',
    text: `${asked} asked to change the email you use for Ply to ${email}. It changes when the link we sent there is opened.\n\nIf that's wrong, talk to them.`,
  }).catch((error) => console.error('The old address was not told about a new email', error))
  return { isEmailed: canSendEmail(environment) }
}
