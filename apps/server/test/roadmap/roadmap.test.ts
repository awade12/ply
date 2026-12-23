import { eq, organization } from '@tracker/database'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { connect, startWork } from '../agent/connect-agent.ts'
import { startTeam } from '../change/start-team.ts'
import { startTestApp, type TestApp } from '../support.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp()
})
afterAll(() => app.stop())

async function startRoadmap() {
  const work = await startTeam(app)
  const [home] = await app.database
    .select()
    .from(organization)
    .where(eq(organization.id, work.organizationId))
  const path = `/api/roadmaps/${home?.slug}/app`
  async function readAsStranger() {
    const response = await app.send(path)
    return { status: response.status, body: await response.json() }
  }
  const change = (id: string, input: unknown) => work.send(`/issues/${id}`, input, 'PATCH')
  const changeTeam = (input: unknown, as?: string) =>
    work.send(`/teams/${work.team.id}`, input, 'PATCH', as)
  return { ...work, readAsStranger, change, changeTeam }
}

it('shows strangers only what was put on a public roadmap', async () => {
  const { createIssue, change, changeTeam, readAsStranger, send } = await startRoadmap()
  const add = async (status: string, title: string, words = {}) => {
    const made = await createIssue({ title, status, description: 'Private plan' })
    await change(made.id, { isOnRoadmap: true, ...words })
    return made
  }
  await createIssue({ title: 'Secret work', status: 'todo' })
  await add('in-review', 'Fix hold in pay flow', {
    roadmapTitle: 'Hold a deposit',
    roadmapText: 'You see how much is held.',
  })
  await add('todo', 'Book ahead')
  await add('backlog', 'Family rides')
  await add('done', 'Receipts by email')
  const deleted = await add('todo', 'Deleted idea')
  await send(`/issues/${deleted.id}`, undefined, 'DELETE')

  expect((await readAsStranger()).status).toBe(404)
  await changeTeam({ isRoadmapPublic: true })
  const { body } = await readAsStranger()
  expect(body).toEqual({
    workspace: 'Harbour',
    team: 'App',
    avatar: 0,
    now: [{ title: 'Hold a deposit', text: 'You see how much is held.' }],
    next: [{ title: 'Book ahead', text: null }],
    later: [{ title: 'Family rides', text: null }],
    shipped: [{ title: 'Receipts by email', finishedAt: expect.any(String) }],
  })

  await changeTeam({ hasRoadmap: false })
  expect((await readAsStranger()).status).toBe(404)
})

it('lets only owners and admins make a roadmap public, and anyone make it private', async () => {
  const { addPerson, changeTeam, readAsStranger } = await startRoadmap()
  const theo = await addPerson('Theo')
  expect((await changeTeam({ isRoadmapPublic: true }, theo.cookie)).status).toBe(403)
  expect((await readAsStranger()).status).toBe(404)
  expect((await changeTeam({ isRoadmapPublic: true })).status).toBe(200)
  expect((await changeTeam({ isRoadmapPublic: false }, theo.cookie)).status).toBe(200)
  expect((await readAsStranger()).status).toBe(404)
})

it('gives every public roadmap a short link of its own', async () => {
  const fresh = crypto.randomUUID().slice(0, 8)
  const [plain, renamed] = [`riders-${fresh}`, `bikes-${fresh}`]
  const mine = await startRoadmap()
  const theirs = await startRoadmap()
  const open = async (name: string) => (await app.send(`/api/roadmaps/${name}`)).status
  const readName = async ({ send, team }: typeof mine) => {
    const { body } = await send('/workspaces')
    return body[0].teams.find(({ id }: { id: string }) => id === team.id).roadmapName as string
  }
  await mine.changeTeam({ name: `Riders ${fresh}!`, isRoadmapPublic: true })
  await theirs.changeTeam({ name: `Riders ${fresh}`, isRoadmapPublic: true })
  expect(await readName(mine)).toBe(plain)
  expect(await readName(theirs)).toMatch(new RegExp(`^${plain}-.{5}$`))
  expect(await open(plain.toUpperCase())).toBe(200)

  expect((await theirs.changeTeam({ roadmapName: plain })).status).toBe(409)
  expect((await theirs.changeTeam({ roadmapName: 'no spaces' })).status).toBe(400)
  const member = await mine.addPerson('Theo')
  expect((await mine.changeTeam({ roadmapName: renamed }, member.cookie)).status).toBe(403)
  expect((await mine.changeTeam({ roadmapName: renamed })).status).toBe(200)
  expect([await open(renamed), await open(plain)]).toEqual([200, 404])

  await mine.changeTeam({ isRoadmapPublic: false })
  expect(await open(renamed)).toBe(404)
})

it('writes a roadmap change down once', async () => {
  const { createIssue, change, readIssue } = await startRoadmap()
  const made = await createIssue({ title: 'Book ahead' })
  await change(made.id, { isOnRoadmap: true, roadmapTitle: 'Book', roadmapText: 'Soon.' })
  const { issue, events } = await readIssue(made.number)
  expect(issue).toMatchObject({ isOnRoadmap: true, roadmapTitle: 'Book', roadmapText: 'Soon.' })
  expect(events.at(-1)).toMatchObject({ kind: 'issue-edited', detail: { fields: ['roadmap'] } })
})

it('lets a connected app read and fill the roadmap', async () => {
  const { agent, issues, post } = await startWork(app)
  await post(issues, { title: 'Book ahead' })
  await post(issues, { title: 'Secret work' })
  const { call } = await connect(app, agent.key)
  const saved = await call('update_issue', {
    issue: 'APP-1',
    isOnRoadmap: true,
    roadmapText: 'Book a bike before you leave home.',
  })
  expect(saved.isError).toBeFalsy()
  const listed = (await call('list_issues', { isOnRoadmap: true })).text
  expect(listed).toContain('Book ahead')
  expect(listed).not.toContain('Secret work')
  expect((await call('read_issue', { issue: 'APP-1' })).text).toContain('before you leave home')
})
