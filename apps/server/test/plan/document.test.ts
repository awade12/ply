import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { startTestApp, type TestApp } from '../support.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp()
})
afterAll(() => app.stop())

const content = (text: string) => ({ type: 'doc', content: [{ type: 'text', text }] })

async function startDocument() {
  const { cookie } = await app.signIn('Sana')
  const { organizationId } = await app.createWorkspace(cookie)
  const projects = `/api/workspaces/${organizationId}/projects`
  const project = await (await app.send(projects, { name: 'Pay and ride' }, cookie)).json()
  const documents = `/api/projects/${project.id}/documents`
  const { id } = await (await app.send(documents, {}, cookie)).json()
  const path = `/api/documents/${id}`
  const read = async (from: string) => (await app.send(from, undefined, cookie)).json()
  const save = (text: string, version: number) =>
    app.send(path, { title: 'Notes', content: content(text), version }, cookie, 'PUT')
  return { cookie, project, documents, id, path, read, save }
}

function sendImage(
  cookie: string,
  projectId: string,
  type: string,
  bytes: Uint8Array<ArrayBuffer>,
) {
  return app.sendBytes(`/api/projects/${projectId}/images`, type, bytes, cookie)
}

describe('docs', () => {
  it('groups saves made close together, and keeps the current text when restoring', async () => {
    const { cookie, path, read, save } = await startDocument()
    await save('first', 1)
    await save('second', 2)
    const [entry, ...rest] = await read(`${path}/versions`)
    expect(rest).toEqual([])

    const restore = `${path}/versions/${entry.id}/restore`
    expect((await app.send(restore, {}, cookie)).status).toBe(200)
    expect(await read(path)).toMatchObject({ version: 4, content: content('second') })
    const versions = await read(`${path}/versions`)
    expect(versions).toHaveLength(2)
    expect(await read(`${path}/versions/${versions[0].id}`)).toMatchObject({
      version: { content: content('second') },
      previous: { content: content('second') },
    })
    expect((await save('late', 3)).status).toBe(409)
  })

  it('brings a deleted doc back', async () => {
    const { cookie, project, documents, id, path, read } = await startDocument()
    await app.send(path, undefined, cookie, 'DELETE')
    expect((await app.send(path, undefined, cookie)).status).toBe(404)
    expect(await read(documents)).toEqual([])
    expect(await read(`/api/projects/${project.id}/deleted-documents`)).toMatchObject([{ id }])

    expect((await app.send(`${path}/restore`, {}, cookie)).status).toBe(200)
    expect(await read(documents)).toMatchObject([{ id }])
  })

  it('stores images and refuses other files', async () => {
    const { cookie, project } = await startDocument()
    const bytes = new Uint8Array([137, 80, 78, 71])
    const { id } = await (await sendImage(cookie, project.id, 'image/png', bytes)).json()
    const saved = await app.send(`/api/images/${id}`, undefined, cookie)
    expect(saved.headers.get('content-type')).toBe('image/png')
    expect(new Uint8Array(await saved.arrayBuffer())).toEqual(bytes)

    expect((await sendImage(cookie, project.id, 'image/svg+xml', bytes)).status).toBe(415)
    const large = new Uint8Array(10 * 1024 * 1024 + 1)
    expect((await sendImage(cookie, project.id, 'image/png', large)).status).toBe(413)
  })

  it('hides history, deleted docs and images from outsiders', async () => {
    const { cookie, project, path, read, save } = await startDocument()
    await save('private', 1)
    const [version] = await read(`${path}/versions`)
    const bytes = new Uint8Array([1])
    const image = await (await sendImage(cookie, project.id, 'image/png', bytes)).json()
    const outsider = await startDocument()
    const paths = [
      `${path}/versions`,
      `${path}/versions/${version.id}`,
      `/api/projects/${project.id}/deleted-documents`,
      `/api/images/${image.id}`,
    ]
    for (const hidden of paths) {
      expect((await app.send(hidden, undefined, outsider.cookie)).status).toBe(404)
    }
    const restore = `${path}/versions/${version.id}/restore`
    expect((await app.send(restore, {}, outsider.cookie)).status).toBe(404)
    await app.send(path, undefined, cookie, 'DELETE')
    expect((await app.send(`${path}/restore`, {}, outsider.cookie)).status).toBe(404)
    expect((await sendImage(outsider.cookie, project.id, 'image/png', bytes)).status).toBe(404)
  })
})
