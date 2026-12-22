import { createHash, randomBytes } from 'node:crypto'
import type { TestApp } from '../support.ts'

const site = 'http://localhost:5173'
const returnAddress = 'http://localhost:43210/callback'
const resource = `${site}/api/mcp`

const readLocation = (response: Response) => new URL(response.headers.get('location') ?? '', site)

export async function askToConnect(app: TestApp, cookie: string) {
  const registered = await app.send('/api/auth/oauth2/register', {
    client_name: 'Claude Code (tracker)',
    redirect_uris: [returnAddress],
    token_endpoint_auth_method: 'none',
    grant_types: ['authorization_code', 'refresh_token'],
    response_types: ['code'],
  })
  const { client_id: clientId } = await registered.json()
  const verifier = randomBytes(32).toString('base64url')
  const query = new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    redirect_uri: returnAddress,
    scope: 'openid profile offline_access',
    state: 'state',
    code_challenge: createHash('sha256').update(verifier).digest('base64url'),
    code_challenge_method: 'S256',
    resource,
  })
  const asked = await app.send(`/api/auth/oauth2/authorize?${query}`, undefined, cookie)
  const page = readLocation(await app.send(readLocation(asked).href.slice(site.length)))
  return { clientId, verifier, page, request: page.searchParams.get('request') ?? '' }
}

export async function requestTokens(app: TestApp, fields: Record<string, string>) {
  const response = await app.request(`${site}/api/auth/oauth2/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ resource, ...fields }),
  })
  return { status: response.status, tokens: await response.json() }
}

export async function connectApp(app: TestApp, cookie: string, organizationId: string) {
  const { clientId, verifier, request } = await askToConnect(app, cookie)
  const allowed = await app.send(
    '/api/connect',
    { request, organizationId, isAllowed: true },
    cookie,
  )
  const { url } = await allowed.json()
  const { tokens } = await requestTokens(app, {
    grant_type: 'authorization_code',
    client_id: clientId,
    code: new URL(url).searchParams.get('code') ?? '',
    code_verifier: verifier,
    redirect_uri: returnAddress,
  })
  return { clientId, token: tokens.access_token, refreshToken: tokens.refresh_token }
}
