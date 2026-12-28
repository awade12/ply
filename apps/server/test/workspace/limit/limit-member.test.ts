import { eq, issue, issueRepeat, member } from '@tracker/database'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { startTestApp, type TestApp } from '../../support.ts'
import { startLimited } from './start-limited.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp({ canEmail: true })
})
afterAll(() => app.stop())

const readTeams = async (organizationId: string) => {
  const rows = await app.database
    .select()
    .from(member)
    .where(eq(member.organizationId, organizationId))
  return new Map(rows.map(({ userId, teamIds }) => [userId, teamIds]))
}

describe('choosing someone’s teams', () => {
  it('is for owners and admins, about members, with teams of the workspace', async () => {
    const { theo, team, setTeams, ownerId, addPerson, send, base } = await startLimited(app)
    const imogen = await addPerson('Imogen')
    expect((await setTeams([team.id], imogen.id, theo.cookie)).status).toBe(403)
    expect((await setTeams(null, theo.id, theo.cookie)).status).toBe(403)
    expect((await setTeams([])).status).toBe(400)
    expect((await setTeams([crypto.randomUUID()])).status).toBe(422)
    const { status } = await setTeams([team.id], ownerId)
    expect([403, 422]).toContain(status)
    const outsider = await app.signIn('Noor')
    expect((await setTeams(null, theo.id, outsider.cookie)).status).toBe(404)

    await send(`${base}/members/${theo.id}`, { role: 'admin' }, 'PATCH')
    const people = (await send(`${base}/members`)).body
    expect(people.find(({ id }: { id: string }) => id === theo.id).teamIds).toBeNull()
    expect((await setTeams([team.id])).status).toBe(422)
  })

  it('frees what they held in the other teams, and their agents follow', async () => {
    const start = await startLimited(app)
    const { theo, team, web, post, base, setTeams, organizationId, createIssue } = start
    await setTeams(null)
    const robot = await post(`${base}/agents`, { name: 'Robot' }, theo.cookie)
    const add = (teamId: string, holderId: string) =>
      post(`/teams/${teamId}/issues`, { title: 'Work', holderId, nextStep: 'Test it' })
    const gone = await add(web.id, theo.id)
    const goneToo = await add(web.id, robot.id)
    const kept = await createIssue({ title: 'Stays', holderId: theo.id })
    const repeat = { every: 'week', nextOn: '2099-01-05', daysEarly: 0, timeZone: 'UTC' }
    await start.send(
      `/issues/${gone.id}`,
      { repeat: { ...repeat, holderId: theo.id } },
      'PATCH',
      theo.cookie,
    )

    expect(await setTeams([team.id])).toEqual({ status: 200, body: { freedCount: 2 } })
    const holders = new Map(
      (await app.database.select().from(issue)).map(({ id, holderId }) => [id, holderId]),
    )
    expect([gone, goneToo, kept].map(({ id }) => holders.get(id))).toEqual([null, null, theo.id])
    const [saved] = await app.database
      .select()
      .from(issueRepeat)
      .where(eq(issueRepeat.issueId, gone.id))
    expect(saved).toMatchObject({ holderId: null, ownerId: start.ownerId })
    const teams = await readTeams(organizationId)
    expect([teams.get(theo.id), teams.get(robot.id)]).toEqual([[team.id], [team.id]])

    const made = await post('/teams', { organizationId, name: 'Mine', code: 'mine' }, theo.cookie)
    expect((await start.read(`/teams/${made.id}/issues`)).status).toBe(200)
    expect((await readTeams(organizationId)).get(robot.id)).toEqual([team.id, made.id])
  })

  it('keeps work and mentions away from people who can’t see the team', async () => {
    const { theo, web, hidden, send, organizationId, read } = await startLimited(app)
    const given = { title: 'Work', holderId: theo.id }
    expect((await send(`/teams/${web.id}/issues`, given)).status).toBe(422)
    expect((await send(`/issues/${hidden.id}/pass`, { holderId: theo.id })).status).toBe(422)
    await send(`/issues/${hidden.id}/comments`, { text: `[@Theo](person:${theo.id}) look` })
    expect((await read(`/moves/${organizationId}`)).body).toMatchObject({ mentions: [] })
  })

  it('shows that an issue waits on something hidden, without saying what', async () => {
    const start = await startLimited(app)
    const { seen, hidden, send, theo, team, createIssue, read, post } = start
    const other = await createIssue({ title: 'Order parts' })
    const change = (waitsOnIds: string[], as?: string) =>
      send(`/issues/${seen.id}`, { waitsOnIds }, 'PATCH', as)
    await change([hidden.id])
    const load = async () => (await read(`/teams/${team.id}/issues/${seen.number}`)).body
    expect((await load()).issue.waitsOn).toMatchObject([
      { number: 0, title: 'An issue in a team you can’t see', isHidden: true },
    ])
    expect((await change([other.id, hidden.id], theo.cookie)).status).toBe(200)
    expect((await load()).issue.waitsOn).toHaveLength(2)
    expect((await change([], theo.cookie)).status).toBe(200)
    expect((await load()).issue.waitsOn).toHaveLength(1)
    const another = await post(`/teams/${start.web.id}/issues`, { title: 'Zebra next' })
    expect((await change([another.id], theo.cookie)).status).toBe(422)

    await send(`/issues/${hidden.id}`, { status: 'done' }, 'PATCH')
    expect(JSON.stringify(await load())).not.toMatch(/zebra/i)
    const whole = (await send(`/teams/${team.id}/issues/${seen.number}`)).body
    expect(JSON.stringify(whole.events)).toContain('Zebra checkout')
  })

  it('can be chosen in the invite', async () => {
    const { base, send, team, web, organizationId, post } = await startLimited(app)
    const imogen = await app.signIn('Imogen')
    const invite = (role: string, teamIds: string[]) =>
      send(`${base}/invites`, { email: imogen.email, role, teamIds })
    expect((await invite('member', [crypto.randomUUID()])).status).toBe(422)
    const { body } = await invite('member', [team.id])
    expect((await send(`${base}/invites`)).body).toMatchObject([{ teamIds: [team.id] }])
    const inviteId = String(body.link).split('invite=')[1]
    await post(`/invites/${inviteId}/accept`, {}, imogen.cookie)
    const { user } = (await send('/auth/get-session', undefined, 'GET', imogen.cookie)).body
    expect((await readTeams(organizationId)).get(user.id)).toEqual([team.id])
    const hidden = await send(`/teams/${web.id}/issues`, undefined, 'GET', imogen.cookie)
    expect(hidden.status).toBe(404)
  })
})
