import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { startTestApp, type TestApp } from '../support.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp()
})
afterAll(() => app.stop())

async function startProject() {
  const { cookie } = await app.signIn('Sana')
  const { organizationId, team } = await app.createWorkspace(cookie)
  const projects = `/api/workspaces/${organizationId}/projects`
  const project = await (await app.send(projects, { name: 'Pay and ride' }, cookie)).json()
  return { cookie, team, projects, project }
}

const content = (text: string) => ({ type: 'doc', content: [{ type: 'text', text }] })

describe('projects', () => {
  it('counts the issues in each project and names their teams', async () => {
    const { cookie, team, projects, project } = await startProject()
    const read = async () => (await app.send(projects, undefined, cookie)).json()
    expect(await read()).toMatchObject([{ teamIds: [] }])
    for (const status of ['done', 'in-review', 'todo']) {
      const body = { title: status, status, projectId: project.id }
      await app.send(`/api/teams/${team.id}/issues`, body, cookie)
    }
    const counts = { teamIds: [team.id], issueCount: 3, activeCount: 1, doneCount: 1 }
    expect(await read()).toMatchObject([counts])
  })

  it('never saves over a newer version of a doc', async () => {
    const { cookie, project } = await startProject()
    const documents = `/api/projects/${project.id}/documents`
    const { id } = await (await app.send(documents, {}, cookie)).json()
    const save = (text: string) => {
      const body = { title: 'Notes', content: content(text), version: 1 }
      return app.send(`/api/documents/${id}`, body, cookie, 'PUT')
    }
    expect((await save('first')).status).toBe(200)
    expect((await save('second')).status).toBe(409)

    const saved = await (await app.send(`/api/documents/${id}`, undefined, cookie)).json()
    expect(saved).toMatchObject({ version: 2, content: content('first') })
  })

  it('hides projects and docs from outsiders, and refuses to link to them', async () => {
    const { cookie, projects, project } = await startProject()
    const documents = `/api/projects/${project.id}/documents`
    const { id } = await (await app.send(documents, {}, cookie)).json()

    const outsider = await startProject()
    const paths = [
      projects,
      documents,
      `/api/projects/${project.id}/issues`,
      `/api/documents/${id}`,
    ]
    for (const path of paths) {
      expect((await app.send(path, undefined, outsider.cookie)).status).toBe(404)
    }
    expect(
      (await app.send(`/api/documents/${id}`, undefined, outsider.cookie, 'DELETE')).status,
    ).toBe(404)
    const body = { title: 'Sneaky', projectId: project.id }
    const linked = await app.send(`/api/teams/${outsider.team.id}/issues`, body, outsider.cookie)
    expect(linked.status).toBe(422)
  })
})
