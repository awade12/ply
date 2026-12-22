import { and, apiKey, eq, issue, member, oauthConsent } from '@tracker/database'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { connectApp } from '../../agent/connect-app.ts'
import { startTeam } from '../../change/start-team.ts'
import { startTestApp, type TestApp } from '../../support.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp()
})
afterAll(() => app.stop())

async function startMembers() {
  const start = await startTeam(app)
  const path = `/workspaces/${start.organizationId}/members`
  const { user } = (await start.send('/auth/get-session')).body
  const setRole = async (id: string, role: string, as?: string) =>
    (await start.send(`${path}/${id}`, { role }, 'PATCH', as)).status
  const remove = (id: string, as?: string) => start.send(`${path}/${id}`, undefined, 'DELETE', as)
  return { ...start, ownerId: user.id as string, setRole, remove }
}

describe('members', () => {
  it('keeps role changes within what each person may do', async () => {
    const { ownerId, addPerson, setRole, remove } = await startMembers()
    const theo = await addPerson('Theo')
    const imogen = await addPerson('Imogen')
    expect(await setRole(imogen.id, 'admin', theo.cookie)).toBe(403)
    expect(await setRole(ownerId, 'member')).toBe(422)
    expect(await setRole(theo.id, 'admin')).toBe(200)
    expect(await setRole(imogen.id, 'admin', theo.cookie)).toBe(200)
    expect(await setRole(theo.id, 'owner', theo.cookie)).toBe(403)
    expect(await setRole(ownerId, 'member', theo.cookie)).toBe(403)
    expect((await remove(ownerId, theo.cookie)).status).toBe(403)
    expect((await remove(ownerId)).status).toBe(422)
    const outsider = await app.signIn('Noor')
    expect(await setRole(theo.id, 'member', outsider.cookie)).toBe(404)
    expect((await remove(theo.id, outsider.cookie)).status).toBe(404)
    expect(await setRole(theo.id, 'owner')).toBe(200)
    expect(await setRole(ownerId, 'member')).toBe(200)
  })

  it('frees their work and closes every way in when someone is removed', async () => {
    const { ownerId, organizationId, addPerson, createIssue, remove, send } = await startMembers()
    const theo = await addPerson('Theo')
    const held = await createIssue({
      title: 'Fix the lock',
      holderId: theo.id,
      nextStep: 'Test it',
    })
    const base = `/workspaces/${organizationId}`
    await send(`${base}/keys`, { name: 'Night script' }, 'POST', theo.cookie)
    const robot = await send(`${base}/agents`, { name: 'Robot' }, 'POST', theo.cookie)
    const agentHeld = await createIssue({ title: 'Check links', holderId: robot.body.id })
    await connectApp(app, theo.cookie, organizationId)

    const removed = await remove(theo.id)
    expect(removed).toEqual({ status: 200, body: { freedCount: 1 } })

    const holders = new Map(
      (await app.database.select().from(issue).where(eq(issue.teamId, held.teamId))).map((row) => [
        row.id,
        row,
      ]),
    )
    expect(holders.get(held.id)).toMatchObject({ holderId: null, nextStep: 'Test it' })
    expect(holders.get(agentHeld.id)).toMatchObject({ holderId: ownerId })
    const { database } = app
    const inWorkspace = and(eq(member.userId, theo.id), eq(member.organizationId, organizationId))
    expect(await database.$count(member, inWorkspace)).toBe(0)
    expect(await database.$count(apiKey, eq(apiKey.userId, theo.id))).toBe(0)
    expect(await database.$count(oauthConsent, eq(oauthConsent.userId, theo.id))).toBe(0)
    expect((await send(`${base}/members`, undefined, 'GET', theo.cookie)).status).toBe(404)
    const passedBack = await send(`/issues/${held.id}/pass`, { holderId: theo.id }, 'POST')
    expect(passedBack.status).toBe(422)
  })
})
