// Better Auth sends people here with a signed copy of what the app asked for.
// It travels in one encoded piece, because routers and sign-in links would otherwise rewrite it and break the signature.
import { verifyOAuthQueryParams } from '@better-auth/oauth-provider'
import type { AllowAppInput } from '@tracker/contract'
import { eq, oauthClient } from '@tracker/database'
import { HTTPException } from 'hono/http-exception'
import { requireMember } from '../account/access.ts'
import type { Services } from '../services.ts'
import { nameApp } from './name-app.ts'

const isSigned = (key: string, params: URLSearchParams) =>
  ['sig', 'ba_param', ...params.getAll('ba_param')].includes(key)

export const packRequest = (query: string) => Buffer.from(query).toString('base64url')

export function alwaysAsk(request: Request) {
  const url = new URL(request.url)
  const prompt = url.searchParams.get('prompt') ?? ''
  if (/\b(consent|none)\b/.test(prompt)) return request
  url.searchParams.set('prompt', `${prompt} consent`.trim())
  return new Request(url, request)
}

async function openRequest({ auth }: Services, packed: string) {
  const params = new URLSearchParams(Buffer.from(packed, 'base64url').toString())
  const signed = [...params].filter(([key]) => isSigned(key, params))
  const query = new URLSearchParams(signed)
  const { secret } = await auth.$context
  if (!(await verifyOAuthQueryParams(query.toString(), secret))) {
    throw new HTTPException(410, {
      message: 'This request is too old. Connect from the app again.',
    })
  }
  return query
}

const describeReturn = (address: string) => {
  const { hostname, protocol, host } = new URL(address)
  if (['localhost', '127.0.0.1', '[::1]'].includes(hostname)) return 'this computer'
  return protocol === 'https:' ? host : address
}

export async function describeRequest(services: Services, packed: string) {
  const query = await openRequest(services, packed)
  const [client] = await services.database
    .select({ name: oauthClient.name })
    .from(oauthClient)
    .where(eq(oauthClient.clientId, query.get('client_id') ?? ''))
  if (!client) throw new HTTPException(404, { message: 'That app is not known here' })
  return {
    name: nameApp(client.name),
    returnsTo: describeReturn(query.get('redirect_uri') ?? ''),
  }
}

export async function answerRequest(
  services: Services,
  userId: string,
  headers: Headers,
  { request, organizationId, isAllowed }: AllowAppInput,
) {
  const { auth, database } = services
  const query = await openRequest(services, request)
  if (isAllowed) {
    await requireMember(database, organizationId, userId)
    await auth.api.setActiveOrganization({ headers, body: { organizationId } })
  }
  const { url } = await auth.api.oauth2Consent({
    headers,
    body: { accept: isAllowed, oauth_query: query.toString() },
  })
  return { url }
}
