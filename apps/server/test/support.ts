// The secret stays the same between runs, because the signing key in the test database is locked with it.
import { randomUUID } from 'node:crypto'
import { migrateDatabase } from '@tracker/database'
import { createApp } from '../src/app.ts'
import { readEnvironment } from '../src/environment.ts'
import type { Device, PushMessage } from '../src/notification/push.ts'
import { createServices } from '../src/services.ts'

const databaseUrl =
  process.env.TEST_DATABASE_URL ?? 'postgres://tracker@localhost:5439/tracker_test'
export const testSecret = 'only-for-tests-'.repeat(3)
const appUrl = 'http://localhost:5173'

export async function startTestApp({
  canEmail = false,
  signUpEmails = '',
  claudeUrl = '',
  storageUrl = '',
} = {}) {
  await migrateDatabase(databaseUrl)
  const emails = new Map<string, string>()
  const pushes: { device: Device; message: PushMessage }[] = []
  const goneEndpoints = new Set<string>()
  const environment = readEnvironment({
    DATABASE_URL: databaseUrl,
    APP_URL: appUrl,
    AUTH_SECRET: testSecret,
    SIGN_UP_EMAILS: signUpEmails,
    CLAUDE_API_URL: claudeUrl,
    STORAGE_URL: storageUrl,
    STORAGE_ACCESS_KEY: 'test',
    STORAGE_SECRET_KEY: 'only-for-tests',
    MAX_FILE_MB: '1',
    SMTP_URL: canEmail ? 'smtp://unused' : '',
  })
  const services = await createServices(
    environment,
    async ({ to, text }) => {
      emails.set(to, text)
    },
    async (device, message) => {
      pushes.push({ device, message })
      return { isGone: goneEndpoints.has(device.endpoint) }
    },
  )
  const app = createApp(services)

  async function signInAs(email: string, name?: string) {
    await send('/api/auth/sign-in/magic-link', { email, name, callbackURL: '/' })
    const link = emails.get(email)?.match(/https?:\S+/)?.[0]
    if (!link) throw new Error('No sign-in link was sent')
    return app.request(link)
  }

  async function signIn(name: string) {
    const email = `${name}-${randomUUID()}@example.com`.toLowerCase()
    const response = await signInAs(email, name)
    const cookie = response.headers
      .getSetCookie()
      .map((value) => value.split(';')[0])
      .join('; ')
    return { cookie, email }
  }

  function send(path: string, body?: unknown, cookie = '', method = body ? 'POST' : 'GET') {
    return app.request(appUrl + path, {
      method,
      headers: { 'content-type': 'application/json', origin: appUrl, cookie },
      body: body ? JSON.stringify(body) : undefined,
    })
  }

  function sendBytes(path: string, type: string, body: Uint8Array<ArrayBuffer>, cookie: string) {
    const headers = {
      'content-type': type,
      'content-length': String(body.length),
      origin: appUrl,
      cookie,
    }
    return app.request(appUrl + path, { method: 'POST', headers, body })
  }

  async function createWorkspace(cookie: string) {
    const slug = randomUUID()
    const created = await send('/api/auth/organization/create', { name: 'Harbour', slug }, cookie)
    const { id: organizationId } = await created.json()
    const team = await send('/api/teams', { organizationId, name: 'App', code: 'app' }, cookie)
    return { organizationId, team: await team.json() }
  }

  return {
    services,
    emails,
    pushes,
    goneEndpoints,
    database: services.database,
    request: app.request,
    send,
    sendBytes,
    signIn,
    signInAs,
    createWorkspace,
    stop: () => services.connection.end(),
  }
}

export type TestApp = Awaited<ReturnType<typeof startTestApp>>
