import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { connect } from '../../agent/connect-agent.ts'
import { connectApp } from '../../agent/connect-app.ts'
import { startTestApp, type TestApp } from '../../support.ts'
import { secret, startLimited } from './start-limited.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp()
})
afterAll(() => app.stop())

describe('a team someone can’t see', () => {
  it('is left out of every list', async () => {
    const { base, organizationId, team, shared, read, limited } = await startLimited(app)
    expect(limited).toEqual({ status: 200, body: { freedCount: 0 } })
    const lists = [
      '/workspaces',
      ...['members', 'agents', 'projects', 'templates', 'unsorted', 'deleted'].map(
        (name) => `${base}/${name}`,
      ),
      `${base}/search?words=zebra`,
      `${base}/search?words=zeb-1`,
      `/moves/${organizationId}`,
      `/moves/${organizationId}/counts`,
      `/projects/${shared.id}/issues`,
      `/teams/${team.id}/issues`,
      `/teams/${team.id}/issues/1`,
    ]
    for (const path of lists) {
      const { status, body } = await read(path)
      expect([path, status]).toEqual([path, 200])
      expect([path, secret.test(JSON.stringify(body))]).toEqual([path, false])
    }
    const [workspace] = (await read('/workspaces')).body
    expect(workspace).toMatchObject({ isLimited: true, teams: [{ id: team.id, place: 0 }] })
    expect((await read(`${base}/projects`)).body).toMatchObject([
      { id: shared.id, teamIds: [team.id], issueCount: 1 },
    ])
    expect((await read(`/projects/${shared.id}/issues`)).body).toHaveLength(1)
  })

  it('is not found, whatever is asked of it', async () => {
    const start = await startLimited(app)
    const { base, web, project, docId, noteId, hidden, template, view, commentId } = start
    const asked: [string, string, unknown?][] = [
      ['GET', `/teams/${web.id}/issues`],
      ['GET', `/teams/${web.id}/issues/1`],
      ['GET', `/teams/${web.id}/cycles`],
      ['GET', `/teams/${web.id}/unsorted`],
      ['GET', `/teams/${web.id}/recap?week=2026-01-05&until=2026-01-05&timeZone=UTC`],
      ['PATCH', `/teams/${web.id}`, { name: 'Mine' }],
      ['POST', `/teams/${web.id}/issues`, { title: 'Hello' }],
      ['PATCH', `/issues/${hidden.id}`, { title: 'Hello' }],
      ['POST', `/issues/${hidden.id}/pass`, { holderId: null }],
      ['POST', `/issues/${hidden.id}/comments`, { text: 'Hello' }],
      ['POST', `/issues/${hidden.id}/template`, { name: 'Hello' }],
      ['DELETE', `/issues/${hidden.id}`],
      ['PATCH', `/comments/${commentId}`, { text: 'Hello' }],
      ['POST', `/comments/${commentId}/done`, {}],
      ['PUT', `/comments/${commentId}/reactions/heart`],
      ['PATCH', `/templates/${template.id}`, { name: 'Hello' }],
      ['DELETE', `/templates/${template.id}`],
      ['DELETE', `/views/${view.id}`],
      ['GET', `/projects/${project.id}/issues`],
      ['GET', `/projects/${project.id}/documents`],
      ['GET', `/projects/${project.id}/deleted-documents`],
      ['PATCH', `/projects/${project.id}`, { name: 'Mine' }],
      ['DELETE', `/projects/${project.id}`],
      ['GET', `/documents/${docId}`],
      ['GET', `/documents/${docId}/versions`],
      ['GET', `/documents/${docId}/turn`],
      ['DELETE', `/documents/${docId}`],
      ['GET', `${base}/documents`],
      ['GET', `${base}/deleted-documents`],
      ['GET', `/documents/${noteId}`],
      ['DELETE', `/documents/${noteId}`],
    ]
    for (const [method, path, body] of asked) {
      const { status } = await start.send(path, body, method, start.theo.cookie)
      expect([method, path, status]).toEqual([method, path, 404])
    }
    await start.send(`/issues/${hidden.id}`, undefined, 'DELETE')
    await start.send(`/projects/${project.id}`, undefined, 'DELETE')
    for (const path of [`/issues/${hidden.id}/restore`, `/projects/${project.id}/restore`]) {
      expect((await start.send(path, {}, 'POST', start.theo.cookie)).status).toBe(404)
    }
  })

  it('stays hidden from the person’s keys, apps and agents', async () => {
    const start = await startLimited(app)
    const { base, organizationId, post, theo, hidden, docId, noteId, project } = start
    const { key } = await post(`${base}/keys`, { name: 'Night script' }, theo.cookie)
    const headers = { authorization: `Bearer ${key}` }
    const ask = async (path: string) => {
      const response = await app.request(`http://localhost:5173/api/v1${path}`, { headers })
      return { status: response.status, text: await response.text() }
    }
    const names = ['teams', 'projects', 'issues', 'templates', 'cycles', 'people', 'moves']
    for (const path of [...names.map((name) => `/${name}`), '/search?words=zebra']) {
      const { status, text } = await ask(path)
      expect([path, status, secret.test(text)]).toEqual([path, 200, false])
    }
    const single = ['/issues/ZEB-1', `/issues/${hidden.id}`, `/projects/${project.id}`]
    for (const path of [...single, `/docs/${docId}`, `/docs/${noteId}`, '/docs']) {
      expect([path, (await ask(path)).status]).toEqual([path, 404])
    }

    const agent = await post(`${base}/agents`, { name: 'Robot' }, theo.cookie)
    const { token } = await connectApp(app, theo.cookie, organizationId)
    for (const access of [agent.key, token]) {
      const { call } = await connect(app, access)
      const calls: [string, Record<string, unknown>?][] = [
        ['read_workspace'],
        ['list_issues'],
        ['list_my_moves'],
        ['search', { words: 'zebra' }],
        ['list_notes'],
        ['list_deleted_docs'],
        ['read_issue', { issue: 'ZEB-1' }],
        ['read_doc', { doc: docId }],
        ['read_doc', { doc: noteId }],
        ['read_project', { project: 'Launch' }],
        ['read_project', { project: 'Z' }],
        ['update_issue', { issue: 'ZEB-1', title: 'Hello' }],
        ['create_issue', { title: 'Hello', team: 'ZEB' }],
      ]
      for (const [name, input] of calls) {
        const { text } = await call(name, input)
        expect([name, text.replace(/ZEB-1/g, '').match(secret)]).toEqual([name, null])
      }
      expect((await call('list_notes')).isError).toBe(true)
      expect((await call('read_issue', { issue: 'ZEB-1' })).isError).toBe(true)
    }
  })
})
