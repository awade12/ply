// SIGN_UP_EMAILS lists who can make an account without an invite, as whole addresses or like @company.com.
// While it's empty, anyone can. People who already have an account can always sign in.
import { and, type Database, eq, invitation, sql, user } from '@tracker/database'
import type { Environment } from '../environment.ts'
import { isPending } from '../workspace/invite/find-invite.ts'

type Settings = Pick<Environment, 'SIGN_UP_EMAILS'>

export const isInviteOnly = ({ SIGN_UP_EMAILS }: Settings) => SIGN_UP_EMAILS.length > 0

export async function canSignUp(database: Database, settings: Settings, address: string) {
  const email = address.trim().toLowerCase()
  const domain = email.slice(email.lastIndexOf('@'))
  const { SIGN_UP_EMAILS } = settings
  if (!isInviteOnly(settings) || SIGN_UP_EMAILS.some((each) => each === email || each === domain)) {
    return true
  }
  const isInvited = and(sql`lower(${invitation.email}) = ${email}`, isPending())
  return (await database.$count(invitation, isInvited)) > 0
}

export async function canSignIn(database: Database, settings: Settings, address: string) {
  const isKnown = eq(user.email, address.trim().toLowerCase())
  return (
    (await canSignUp(database, settings, address)) || (await database.$count(user, isKnown)) > 0
  )
}
