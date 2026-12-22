import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { startTestApp, type TestApp } from '../support.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp()
})
afterAll(() => app.stop())

const findLink = (email: string) => app.emails.get(email)?.match(/https?:\S+/)?.[0] ?? ''

async function readEmail(cookie: string) {
  const session = await (await app.send('/api/auth/get-session', undefined, cookie)).json()
  return session?.user.email
}

describe('your account', () => {
  it('lists your devices without their secrets and signs the others out', async () => {
    const first = await app.signIn('Sana')
    const second = await app.signInAs(first.email)
    const cookie = second.headers
      .getSetCookie()
      .map((value) => value.split(';')[0])
      .join('; ')
    const list = async () => (await app.send('/api/devices', undefined, cookie)).json()
    const devices = await list()
    expect(devices).toHaveLength(2)
    expect(devices.filter(({ isThisOne }: { isThisOne: boolean }) => isThisOne)).toHaveLength(1)
    expect(devices[0]).not.toHaveProperty('token')

    expect((await app.send('/api/auth/revoke-other-sessions', {}, cookie)).status).toBe(200)
    expect(await list()).toHaveLength(1)
    expect((await app.send('/api/devices', undefined, first.cookie)).status).toBe(401)
  })

  it('changes your email only after both addresses agree', async () => {
    const { cookie, email } = await app.signIn('Sana')
    const newEmail = `new-${email}`
    app.emails.delete(email)
    const input = { newEmail, callbackURL: '/' }
    expect((await app.send('/api/auth/change-email', input, cookie)).status).toBe(200)
    expect(app.emails.has(newEmail)).toBe(false)
    await app.request(findLink(email))
    expect(await readEmail(cookie)).toBe(email)
    await app.request(findLink(newEmail))
    expect(await readEmail(cookie)).toBe(newEmail)
  })
})
