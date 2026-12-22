import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { connect, startWork } from '../agent/connect-agent.ts'
import { startTestApp, type TestApp } from '../support.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp()
})
afterAll(() => app.stop())

const bytes = new Uint8Array([137, 80, 78, 71])

async function startNotes() {
  const { cookie } = await app.signIn('Sana')
  const { organizationId } = await app.createWorkspace(cookie)
  const base = `/api/workspaces/${organizationId}`
  const notes = `${base}/documents`
  const read = async (path: string) => (await app.send(path, undefined, cookie)).json()
  const post = async (path: string, body: unknown) => (await app.send(path, body, cookie)).json()
  const { id } = await post(notes, { title: 'How we work' })
  return { cookie, base, notes, id, path: `/api/documents/${id}`, read, post }
}

describe('notes for the whole workspace', () => {
  it('keeps them apart from project docs, and finds both', async () => {
    const { base, notes, id, read, post } = await startNotes()
    const project = await post(`${base}/projects`, { name: 'Pay and ride' })
    const documents = `/api/projects/${project.id}/documents`
    const doc = await post(documents, { title: 'How we charge' })

    expect(await read(notes)).toMatchObject([{ id, projectId: null }])
    expect(await read(documents)).toMatchObject([{ id: doc.id, projectId: project.id }])
    const found = (await read(`${base}/search?words=how`)).documents
    expect(found.map((each: { id: string }) => each.id).toSorted()).toEqual([id, doc.id].toSorted())
  })

  it('deletes and restores them', async () => {
    const { cookie, base, notes, id, path, read } = await startNotes()
    await app.send(path, undefined, cookie, 'DELETE')
    expect(await read(notes)).toEqual([])
    expect(await read(`${base}/deleted-documents`)).toMatchObject([{ id }])
    expect((await app.send(`${path}/restore`, {}, cookie)).status).toBe(200)
    expect(await read(notes)).toMatchObject([{ id }])
  })

  it('hides notes and their pictures from outsiders', async () => {
    const { cookie, base, notes, path } = await startNotes()
    const sent = await app.sendBytes(`${path}/images`, 'image/png', bytes, cookie)
    const image = `/api/images/${(await sent.json()).id}`
    expect((await app.send(image, undefined, cookie)).status).toBe(200)

    const outsider = (await startNotes()).cookie
    for (const hidden of [notes, `${base}/deleted-documents`, path, `${path}/versions`, image]) {
      expect((await app.send(hidden, undefined, outsider)).status).toBe(404)
    }
    expect((await app.send(notes, { title: 'Mine' }, outsider)).status).toBe(404)
    expect((await app.sendBytes(`${path}/images`, 'image/png', bytes, outsider)).status).toBe(404)
    await app.send(path, undefined, cookie, 'DELETE')
    expect((await app.send(`${path}/restore`, {}, outsider)).status).toBe(404)
  })

  it('lets agents write them and show any issue', async () => {
    const { agent } = await startWork(app)
    const { call } = await connect(app, agent.key)
    await call('create_issue', { title: 'Fix the lock' })
    const text = 'Start here\n\n[[APP-1]]'
    const created = JSON.parse((await call('create_doc', { title: 'Plan', text })).text)
    expect(created.link).toContain(`/notes?doc=${created.doc}`)
    const { notes } = JSON.parse((await call('list_notes', {})).text)
    expect(notes).toMatchObject([{ doc: created.doc, title: 'Plan' }])
    const read = JSON.parse((await call('read_doc', { doc: created.doc })).text)
    expect(read).toMatchObject({ project: null, text })
  })
})
