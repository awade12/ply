import { member } from '@tracker/database'
import type { TestApp } from '../support.ts'

export async function startTeam(app: TestApp) {
  const { cookie } = await app.signIn('Sana')
  const { organizationId, team } = await app.createWorkspace(cookie)
  const send = async (path: string, body?: unknown, method?: string, as = cookie) => {
    const response = await app.send(`/api${path}`, body, as, method)
    return { status: response.status, body: await response.json() }
  }
  const createIssue = async (input: Record<string, unknown>) =>
    (await send(`/teams/${team.id}/issues`, input)).body
  const readIssue = async (number: number) =>
    (await send(`/teams/${team.id}/issues/${number}`)).body

  async function addPerson(name: string) {
    const person = await app.signIn(name)
    const { user } = (await send('/auth/get-session', undefined, undefined, person.cookie)).body
    const createdAt = new Date()
    await app.database
      .insert(member)
      .values({ id: user.id, organizationId, userId: user.id, role: 'member', createdAt })
    return { ...person, id: user.id as string }
  }
  return { cookie, organizationId, team, send, createIssue, readIssue, addPerson }
}
