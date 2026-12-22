import { eq, invitation, member } from '@tracker/database'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { startTeam } from '../../change/start-team.ts'
import { startTestApp, type TestApp } from '../../support.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp({ canEmail: true })
})
afterAll(() => app.stop())

async function startInvites() {
  const start = await startTeam(app)
  const path = `/workspaces/${start.organizationId}/invites`
  const invite = async (email: string, role = 'member', as?: string) => {
    const { status, body } = await start.send(path, { email, role }, 'POST', as)
    return { status, body, id: String(body.link).split('invite=')[1] ?? '' }
  }
  const accept = (id: string, as: string) => start.send(`/invites/${id}/accept`, {}, 'POST', as)
  const list = async () => (await start.send(path)).body
  return { ...start, path, invite, accept, list }
}

describe('invites', () => {
  it('emails a link that only the invited person can use, once', async () => {
    const { invite, accept, list, send, organizationId } = await startInvites()
    const theo = await app.signIn('Theo')
    const outsider = await app.signIn('Imogen')
    const { status, body, id } = await invite(theo.email.toUpperCase(), 'admin')
    expect(status).toBe(201)
    expect(body.isEmailed).toBe(true)
    expect(app.emails.get(theo.email)).toContain(body.link)

    expect((await send(`/invites/${id}`, undefined, 'GET', outsider.cookie)).status).toBe(403)
    expect((await accept(id, outsider.cookie)).status).toBe(403)
    expect((await send(`/invites/${id}`, undefined, 'GET', theo.cookie)).body).toEqual({
      workspaceName: 'Harbour',
      inviterName: 'Sana',
      role: 'admin',
    })
    expect((await accept(id, theo.cookie)).status).toBe(200)
    expect((await accept(id, theo.cookie)).status).toBe(404)
    expect(await list()).toEqual([])
    const members = (await send(`/workspaces/${organizationId}/members`)).body
    expect(members).toMatchObject([{ role: 'owner' }, { email: theo.email, role: 'admin' }])
    expect((await invite(theo.email)).status).toBe(422)
  })

  it('stops working when it expires or is cancelled', async () => {
    const { invite, accept, list, send, path } = await startInvites()
    const theo = await app.signIn('Theo')
    const expired = await invite(theo.email)
    await app.database
      .update(invitation)
      .set({ expiresAt: new Date(0) })
      .where(eq(invitation.id, expired.id))
    expect((await accept(expired.id, theo.cookie)).status).toBe(404)
    expect(await list()).toEqual([])

    const renewed = await invite(theo.email)
    expect(renewed.id).toBe(expired.id)
    expect((await send(`${path}/${renewed.id}`, undefined, 'DELETE')).status).toBe(200)
    expect((await accept(renewed.id, theo.cookie)).status).toBe(404)
  })

  it('is only for owners and admins, and only owners invite owners', async () => {
    const { invite, addPerson, send, path, organizationId } = await startInvites()
    const theo = await addPerson('Theo')
    expect((await invite('new@example.com', 'member', theo.cookie)).status).toBe(403)
    expect((await send(path, undefined, 'GET', theo.cookie)).status).toBe(403)
    const outsider = await app.signIn('Imogen')
    expect((await invite('new@example.com', 'member', outsider.cookie)).status).toBe(404)
    expect((await send(path, undefined, 'GET', outsider.cookie)).status).toBe(404)

    await app.database.update(member).set({ role: 'admin' }).where(eq(member.userId, theo.id))
    expect((await invite('new@example.com', 'member', theo.cookie)).status).toBe(201)
    expect((await invite('new@example.com', 'owner', theo.cookie)).status).toBe(403)
    expect((await invite('new@example.com', 'boss')).status).toBe(400)
    expect((await invite('not an email')).status).toBe(400)

    const direct = { organizationId, email: 'new@example.com', role: 'member' }
    expect((await app.send('/api/auth/organization/invite-member', direct)).status).toBe(404)
  })
})
