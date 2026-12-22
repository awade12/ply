import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { startTestApp, type TestApp } from '../support.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp()
})
afterAll(() => app.stop())

async function startWork() {
  const { cookie } = await app.signIn('Sana')
  const { organizationId, team } = await app.createWorkspace(cookie)
  const read = async (path: string) => (await app.send(`/api${path}`, undefined, cookie)).json()
  const post = async (path: string, body: unknown = {}) =>
    (await app.send(`/api${path}`, body, cookie)).json()
  const remove = (path: string) => app.send(`/api${path}`, undefined, cookie, 'DELETE')
  const issues = `/teams/${team.id}/issues`
  const listTitles = async () =>
    (await read(issues)).map(({ title }: { title: string }) => title).sort()
  return { organizationId, read, post, remove, issues, listTitles, cookie }
}

describe('deleted issues', () => {
  it('takes sub-issues along and brings back the same ones', async () => {
    const { organizationId, read, post, remove, issues, listTitles } = await startWork()
    const parent = await post(issues, { title: 'Parent' })
    const early = await post(issues, { title: 'Early', parentId: parent.id })
    await post(issues, { title: 'Late', parentId: parent.id })
    await post(issues, { title: 'Other' })

    await remove(`/issues/${early.id}`)
    expect((await read(`${issues}/${parent.number}`)).issue.subIssueCounts.issueCount).toBe(1)
    await remove(`/issues/${parent.id}`)
    expect(await listTitles()).toEqual(['Other'])
    const { issues: deleted } = await read(`/workspaces/${organizationId}/deleted`)
    expect(deleted.map(({ title }: { title: string }) => title)).toEqual(['Parent', 'Early'])

    await post(`/issues/${early.id}/restore`)
    expect((await read(`${issues}/${early.number}`)).issue.parentId).toBeNull()
    await post(`/issues/${parent.id}/restore`)
    expect(await listTitles()).toEqual(['Early', 'Late', 'Other', 'Parent'])
    const kinds = (await read(`${issues}/${parent.number}`)).events.map(
      ({ kind }: { kind: string }) => kind,
    )
    expect(kinds).toEqual(['issue-created', 'issue-deleted', 'issue-restored'])
  })

  it('hides a deleted issue everywhere and refuses changes to it', async () => {
    const { organizationId, read, post, remove, issues, cookie } = await startWork()
    const session = await read('/auth/get-session')
    const issue = await post(issues, { title: 'Walrus', holderId: session.user.id })
    await remove(`/issues/${issue.id}`)

    expect((await read(`/moves/${organizationId}`)).yours).toEqual([])
    expect(await read(`/moves/${organizationId}/counts`)).toEqual([])
    expect((await read(`/workspaces/${organizationId}/search?words=walrus`)).issues).toEqual([])
    const attempts = await Promise.all([
      app.send(`/api${issues}/${issue.number}`, undefined, cookie),
      app.send(`/api/issues/${issue.id}`, { status: 'done' }, cookie, 'PATCH'),
      app.send(`/api/issues/${issue.id}/comments`, { text: 'Hi' }, cookie),
      remove(`/issues/${issue.id}`),
    ])
    expect(attempts.map(({ status }) => status)).toEqual([404, 404, 404, 404])
  })

  it('leaves a cycle that finished while the issue was deleted', async () => {
    const { read, post, remove, issues } = await startWork()
    const cycles = issues.replace('/issues', '/cycles')
    const cycle = await post(cycles, { startsOn: '2026-12-21', weeks: 2 })
    const issue = await post(issues, { title: 'Left behind', cycleId: cycle.id })
    await remove(`/issues/${issue.id}`)
    await post(`/cycles/${cycle.id}/finish`, { today: '2026-12-22', leftovers: 'no-cycle' })
    expect((await read(cycles))[0].issueCount).toBe(0)
    await post(`/issues/${issue.id}/restore`)
    expect((await read(`${issues}/${issue.number}`)).issue.cycleId).toBeNull()
  })
})

describe('deleted projects', () => {
  it('keeps the issues, hides the docs, and puts everything back', async () => {
    const { organizationId, read, post, remove, issues, cookie } = await startWork()
    const projects = `/workspaces/${organizationId}/projects`
    const project = await post(projects, { name: 'Pay and ride' })
    const issue = await post(issues, { title: 'Refunds', projectId: project.id })
    const document = await post(`/projects/${project.id}/documents`, { title: 'Walrus notes' })
    const readProjectId = async () => (await read(`${issues}/${issue.number}`)).issue.projectId
    const readDocument = () => app.send(`/api/documents/${document.id}`, undefined, cookie)

    await remove(`/projects/${project.id}`)
    expect(await read(projects)).toEqual([])
    expect(await readProjectId()).toBeNull()
    expect((await readDocument()).status).toBe(404)
    expect((await read(`/workspaces/${organizationId}/search?words=walrus`)).documents).toEqual([])
    expect((await read(`/workspaces/${organizationId}/deleted`)).projects).toHaveLength(1)

    await post(`/projects/${project.id}/restore`)
    expect(await readProjectId()).toBe(project.id)
    expect((await readDocument()).status).toBe(200)
  })

  it('hides deleting and restoring from outsiders', async () => {
    const { organizationId, post, remove, issues } = await startWork()
    const project = await post(`/workspaces/${organizationId}/projects`, { name: 'Secret' })
    const issue = await post(issues, { title: 'Secret' })
    const { cookie } = await app.signIn('Omar')
    const attempt = (path: string, method: string) =>
      app.send(`/api${path}`, undefined, cookie, method)
    const refused = [
      await attempt(`/issues/${issue.id}`, 'DELETE'),
      await attempt(`/projects/${project.id}`, 'DELETE'),
      await attempt(`/workspaces/${organizationId}/deleted`, 'GET'),
    ]
    await remove(`/issues/${issue.id}`)
    await remove(`/projects/${project.id}`)
    refused.push(await attempt(`/issues/${issue.id}/restore`, 'POST'))
    refused.push(await attempt(`/projects/${project.id}/restore`, 'POST'))
    expect(refused.map(({ status }) => status)).toEqual([404, 404, 404, 404, 404])
  })
})
