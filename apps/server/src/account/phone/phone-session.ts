// The phone app sends its session in the Authorization header, signed the way Better Auth signs its cookie.
// Only Ply's own routes read it. Better Auth's addresses keep working with cookies alone.
import { createHmac } from 'node:crypto'
import type { Auth } from '../auth.ts'

const scheme = 'Bearer '
const phoneName = 'Ply for iPhone'

function sign(token: string, secret: string) {
  return `${token}.${createHmac('sha256', secret).update(token).digest('base64')}`
}

export async function readSession(auth: Auth, headers: Headers) {
  const authorization = headers.get('authorization')
  if (!authorization?.startsWith(scheme)) return auth.api.getSession({ headers })
  const { authCookies } = await auth.$context
  const value = encodeURIComponent(authorization.slice(scheme.length))
  const cookie = `${authCookies.sessionToken.name}=${value}`
  return auth.api.getSession({ headers: new Headers({ cookie }) })
}

export async function startPhoneSession(auth: Auth, userId: string) {
  const { internalAdapter, secret } = await auth.$context
  const { token } = await internalAdapter.createSession(userId, false, { userAgent: phoneName })
  return sign(token, secret)
}

export async function endPhoneSession(auth: Auth, headers: Headers) {
  const found = await readSession(auth, headers)
  if (!found) return
  const { internalAdapter } = await auth.$context
  await internalAdapter.deleteSession(found.session.token)
}
