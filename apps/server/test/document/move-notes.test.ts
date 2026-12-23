import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { connect, startWork } from '../agent/connect-agent.ts'
import { startTestApp, type TestApp } from '../support.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp()
})
afterAll(() => app.stop())

const bytes = new Uint8Array([137, 80, 78, 71])

async function startPlaces() {
  const { cookie } = await app.signIn('Sana')
  const { organizationId } = await app.createWorkspace(cookie)
  const base = `/api/workspaces/${organizationId}`
  const read = async (path: string) => (await app.send(path, undefined, cookie)).json()
  const post = async (path: string, body: unknown) => (await app.send(path, body, cookie)).json()
  const addProject = async (name: string) => {
    const { id } = await post(`${base}/projects`, { name })
    return { id, path: `/api/projects/${id}`, documents: `/api/projects/${id}/documents` }
  }
  const move = (id: string, projectId: string | null) =>
    app.send(`/api/documents/${id}`, { projectId }, cookie, 'PATCH')
  const addPicture = async (id: string) =>
    (await app.sendBytes(`/api/documents/${id}/images`, 'image/png', bytes, cookie)).json()
  const show = (id: string, images: string[], version: number) => {
    const content = images.map((imageId) => ({ type: 'imageBlock', attrs: { imageId } }))
    const input = { title: 'Plan', content: { type: 'doc', content }, version }
    return app.send(`/api/documents/${id}`, input, cookie, 'PUT')
  }
  const see = async (imageId: string) =>
    (await app.send(`/api/images/${imageId}`, undefined, cookie)).status
  return { cookie, notes: `${base}/documents`, read, post, addProject, move, addPicture, show, see }
}

describe('moving notes', () => {
  it('goes from a project to everyone, and on to another project', async () => {
    const { notes, read, post, addProject, move } = await startPlaces()
    const [first, second] = [await addProject('Pay and ride'), await addProject('Better docks')]
    const { id } = await post(first.documents, { title: 'Plan' })

    expect((await move(id, null)).status).toBe(200)
    expect(await read(first.documents)).toEqual([])
    expect(await read(notes)).toMatchObject([{ id, projectId: null, version: 1 }])

    await move(id, second.id)
    expect(await read(notes)).toEqual([])
    expect(await read(second.documents)).toMatchObject([{ id, projectId: second.id }])
  })

  it('takes its pictures along, but not those another doc shows', async () => {
    const { cookie, post, addProject, move, addPicture, show, see } = await startPlaces()
    const project = await addProject('Pay and ride')
    const { id } = await post(project.documents, { title: 'Plan' })
    const other = await post(project.documents, { title: 'Other' })
    const [older, own, shared] = [await addPicture(id), await addPicture(id), await addPicture(id)]
    await show(id, [older.id], 1)
    await show(id, [own.id, shared.id], 2)
    await show(other.id, [shared.id], 1)

    await move(id, null)
    for (const picture of [older, own, shared]) expect(await see(picture.id)).toBe(200)
    await app.send(project.path, undefined, cookie, 'DELETE')
    expect(await see(own.id)).toBe(200)
    expect(await see(shared.id)).toBe(404)
  })

  it('stays inside its workspace', async () => {
    const mine = await startPlaces()
    const theirs = await startPlaces()
    const { id } = await mine.post(mine.notes, { title: 'Plan' })
    const project = await theirs.addProject('Secret')
    expect((await mine.move(id, project.id)).status).toBe(404)
    expect((await theirs.move(id, project.id)).status).toBe(404)
    expect(await mine.read(mine.notes)).toMatchObject([{ id }])

    const { organizationId } = await app.createWorkspace(mine.cookie)
    const own = await mine.post(`/api/workspaces/${organizationId}/projects`, { name: 'Elsewhere' })
    expect((await mine.move(id, own.id)).status).toBe(404)
  })

  it('works for agents by project name', async () => {
    const { agent } = await startWork(app)
    const { call } = await connect(app, agent.key)
    await call('create_project', { name: 'Better docks' })
    const { doc } = JSON.parse((await call('create_doc', { title: 'Plan', text: 'Hi' })).text)
    const readPlace = async () => JSON.parse((await call('read_doc', { doc })).text).project

    await call('arrange_doc', { doc, project: 'better docks' })
    expect(await readPlace()).toBe('Better docks')
    await call('arrange_doc', { doc, isPinned: true })
    expect(await readPlace()).toBe('Better docks')
    await call('arrange_doc', { doc, project: null })
    expect(await readPlace()).toBeNull()
  })
})
