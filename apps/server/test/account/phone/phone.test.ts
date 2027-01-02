import { createHash, randomBytes } from 'node:crypto'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { startTestApp, type TestApp } from '../../support.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp()
})
afterAll(() => app.stop())

const createSecret = () => randomBytes(32).toString('base64url')
const hash = (text: string) => createHash('sha256').update(text).digest('base64url')

async function askCode(cookie: string, verifier: string) {
  const answer = await app.send('/api/phone/codes', { challenge: hash(verifier) }, cookie)
  expect(answer.status).toBe(201)
  return new URL((await answer.json()).url).searchParams.get('code') ?? ''
}

const start = (code: string, verifier: string) =>
  app.send('/api/phone/sessions', { code, verifier })

async function signInPhone(cookie: string) {
  const verifier = createSecret()
  const { token } = await (await start(await askCode(cookie, verifier), verifier)).json()
  return { authorization: `Bearer ${token}` }
}

describe('the phone app', () => {
  it('signs in as the person who allowed it, and out again', async () => {
    const { cookie, email } = await app.signIn('Sana')
    const headers = await signInPhone(cookie)
    const user = await app.request('/api/phone/user', { headers })
    expect((await user.json()).email).toBe(email)
    expect((await app.request('/api/workspaces', { headers })).status).toBe(200)

    const devices = await (await app.request('/api/devices', { headers })).json()
    expect(devices).toHaveLength(2)
    expect(devices.find((each: { isThisOne: boolean }) => each.isThisOne).userAgent).toBe(
      'Ply for iPhone',
    )

    await app.request('/api/phone/sessions', { method: 'DELETE', headers })
    expect((await app.request('/api/workspaces', { headers })).status).toBe(401)
    expect((await app.send('/api/workspaces', undefined, cookie)).status).toBe(200)
  })

  it('hears about moves until it signs out', async () => {
    const { cookie } = await app.signIn('Sana')
    const phone = { ...(await signInPhone(cookie)), 'content-type': 'application/json' }
    const readEndpoints = async () =>
      (await (await app.send('/api/notifications', undefined, cookie)).json()).endpoints
    const add = (token: string) =>
      app.request('/api/notifications/phones', {
        method: 'POST',
        headers: phone,
        body: JSON.stringify({ token, isTest: true }),
      })
    const token = randomBytes(32).toString('hex')
    expect((await add('../../elsewhere')).status).toBe(400)
    expect((await add(token)).status).toBe(201)
    expect((await add(token)).status).toBe(201)
    expect(await readEndpoints()).toEqual([`https://api.sandbox.push.apple.com/3/device/${token}`])
    await app.request('/api/phone/sessions', { method: 'DELETE', headers: phone })
    expect(await readEndpoints()).toEqual([])
  })

  it('takes a code once, and only from the phone that asked', async () => {
    const { cookie } = await app.signIn('Sana')
    const verifier = createSecret()
    const caught = await askCode(cookie, verifier)
    expect((await start(caught, createSecret())).status).toBe(401)
    expect((await start(caught, verifier)).status).toBe(401)

    const code = await askCode(cookie, verifier)
    expect((await start(code, verifier)).status).toBe(201)
    expect((await start(code, verifier)).status).toBe(401)
  })

  it('refuses strangers and changed sessions', async () => {
    const challenge = hash(createSecret())
    expect((await app.send('/api/phone/codes', { challenge })).status).toBe(401)
    const { cookie } = await app.signIn('Sana')
    const { authorization } = await signInPhone(cookie)
    const unsigned = authorization.split('.')[0] ?? ''
    for (const changed of [unsigned, `${unsigned}.${hash('guess')}`, 'Bearer ']) {
      const headers = { authorization: changed }
      expect((await app.request('/api/workspaces', { headers })).status).toBe(401)
    }
  })

  it('is signed out with the other devices', async () => {
    const { cookie } = await app.signIn('Sana')
    const headers = await signInPhone(cookie)
    await app.send('/api/auth/revoke-other-sessions', {}, cookie)
    expect((await app.request('/api/workspaces', { headers })).status).toBe(401)
  })
})
