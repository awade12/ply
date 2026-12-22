import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { startTestApp, type TestApp } from '../support.ts'

const boss = `boss-${randomUUID()}@example.com`
let app: TestApp
beforeAll(async () => {
  app = await startTestApp({ signUpEmails: ` ${boss.toUpperCase()}, @studio.example ` })
})
afterAll(() => app.stop())

const ask = (email: string) =>
  app.send('/api/auth/sign-in/magic-link', { email, name: 'Someone', callbackURL: '/' })

it('lets in only the listed people and their company', async () => {
  expect((await app.signInAs(boss)).status).toBe(302)
  expect((await app.signInAs(`noor-${randomUUID()}@studio.example`)).status).toBe(302)
  const options = await app.send('/api/sign-in-options')
  expect(await options.json()).toMatchObject({ inviteOnly: true })
})

it('sends strangers nothing, and answers them the same way', async () => {
  for (const email of [
    `stranger-${randomUUID()}@example.com`,
    `x-${randomUUID()}@evil-studio.example`,
    `x-${randomUUID()}@studio.example.evil.com`,
  ]) {
    expect((await ask(email)).status).toBe((await ask(boss)).status)
    expect(app.emails.has(email)).toBe(false)
  }
})

it('makes no account for a stranger who comes in another way', async () => {
  const { internalAdapter } = await app.services.auth.$context
  const create = (email: string, emailVerified: boolean) =>
    internalAdapter.createUser({ email, emailVerified, name: 'Someone' }, { method: 'test' })
  await expect(create(`stranger-${randomUUID()}@example.com`, true)).rejects.toThrow(
    'You need an invite',
  )
  await expect(create(`new-${randomUUID()}@studio.example`, false)).rejects.toThrow(
    'You need an invite',
  )
})

it('lets invited people in, and back in after they joined', async () => {
  const response = await app.signInAs(boss)
  const cookie = response.headers
    .getSetCookie()
    .map((value) => value.split(';')[0])
    .join('; ')
  const { organizationId } = await app.createWorkspace(cookie)
  const email = `theo-${randomUUID()}@example.com`
  const invited = await app.send(
    `/api/workspaces/${organizationId}/invites`,
    { email, role: 'member' },
    cookie,
  )
  expect(invited.ok).toBe(true)
  app.emails.delete(email)
  expect((await app.signInAs(email)).status).toBe(302)
  const [{ id }] = await (
    await app.send(`/api/workspaces/${organizationId}/invites`, undefined, cookie)
  ).json()
  await app.send(`/api/workspaces/${organizationId}/invites/${id}`, undefined, cookie, 'DELETE')
  app.emails.delete(email)
  expect((await app.signInAs(email)).status).toBe(302)
})
