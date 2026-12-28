import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { startTestApp, type TestApp } from '../../support.ts'
import { startLimited } from '../limit/start-limited.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp({ canEmail: true })
})
afterAll(() => app.stop())

const findLink = (email: string) => app.emails.get(email)?.match(/https?:\S+/)?.[0]
const newAddress = () => `new-${crypto.randomUUID()}@example.com`

async function start() {
  const { theo, base, send, addPerson, ownerId } = await startLimited(app)
  const change = (email: string, userId = theo.id, as?: string) =>
    send(`${base}/members/${userId}/email`, { email }, 'PUT', as)
  const readEmail = async () =>
    (await send('/auth/get-session', undefined, 'GET', theo.cookie)).body.user.email
  return { theo, base, send, addPerson, ownerId, change, readEmail }
}

describe('changing someone’s email', () => {
  it('waits for the new address to agree and tells the old one', async () => {
    const { change, readEmail, theo, base, send } = await start()
    const old = await readEmail()
    const email = newAddress()
    expect(await change(email.toUpperCase())).toEqual({ status: 200, body: { isEmailed: true } })
    expect(app.emails.get(old)).toContain(email)
    expect(findLink(old)).toBeUndefined()
    expect(await readEmail()).toBe(old)

    const link = findLink(email) ?? ''
    expect((await app.request(link)).headers.get('location')).toBe('/')
    expect(await readEmail()).toBe(email)
    expect((await app.signInAs(email)).status).toBe(302)
    const people = (await send(`${base}/members`)).body
    expect(people.find(({ id }: { id: string }) => id === theo.id).email).toBe(email)

    await change(newAddress())
    await app.request(link)
    expect(await readEmail()).toBe(email)
  })

  it('is for owners and admins, and only owners for owners', async () => {
    const { change, theo, addPerson, ownerId, send, base } = await start()
    const imogen = await addPerson('Imogen')
    const outsider = await app.signIn('Noor')
    expect((await change(newAddress(), imogen.id, theo.cookie)).status).toBe(403)
    expect((await change(newAddress(), theo.id, outsider.cookie)).status).toBe(404)
    expect((await change(newAddress(), theo.id, '')).status).toBe(401)
    await send(`${base}/members/${theo.id}`, { role: 'admin' }, 'PATCH')
    expect((await change(newAddress(), imogen.id, theo.cookie)).status).toBe(200)
    expect((await change(newAddress(), ownerId, theo.cookie)).status).toBe(403)
    expect((await change(newAddress(), ownerId)).status).toBe(422)
    expect((await change('nope')).status).toBe(400)
  })

  it('leaves people alone who are in another workspace too', async () => {
    const { change, theo, readEmail } = await start()
    await app.createWorkspace(theo.cookie)
    const email = newAddress()
    expect((await change(email)).status).toBe(422)
    expect((await change(await readEmail())).status).toBe(422)
    expect(app.emails.has(email)).toBe(false)
  })

  it('doesn’t say when an address already has an account', async () => {
    const { change, readEmail } = await start()
    const { email } = await app.signIn('Noor')
    const old = await readEmail()
    expect(await change(email)).toEqual({ status: 200, body: { isEmailed: true } })
    expect(findLink(email)).toBeUndefined()
    expect(await readEmail()).toBe(old)
  })
})
