import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { openTools } from '../../src/assistant/chat/open-tools.ts'
import { startTeam } from '../change/start-team.ts'
import { startKey } from '../public-api/start-key.ts'
import { startTestApp, type TestApp } from '../support.ts'
import { startStorage } from './start-storage.ts'

let storage: Awaited<ReturnType<typeof startStorage>>
let app: TestApp
beforeAll(async () => {
  storage = await startStorage()
  app = await startTestApp({ storageUrl: storage.url })
})
afterAll(async () => {
  await app.stop()
  storage.stop()
})

async function start() {
  const { key, ...rest } = await startKey(app)
  await rest.createIssue({ title: 'Sign the contract' })
  const upload = (name: string, body: string, type = 'application/x-www-form-urlencoded') =>
    app.request(`http://localhost:5173/api/v1/issues/APP-1/files?name=${name}`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${key}`,
        'content-type': type,
        'content-length': String(body.length),
      },
      body,
    })
  return { ...rest, upload }
}

describe('files for scripts and AI apps', () => {
  it('lets a script add, list, download and remove a file', async () => {
    const { call, fetchRaw, upload } = await start()
    const added = await upload('report.pdf', '%PDF-1.7')
    expect(added.status).toBe(201)
    const file = await added.json()
    expect(file).toMatchObject({ name: 'report.pdf', type: 'application/pdf', size: 8 })
    expect((await call('/issues/APP-1/files')).body).toEqual({ data: [file], nextCursor: null })
    const download = await fetchRaw(`/files/${file.id}`)
    expect(await download.text()).toBe('%PDF-1.7')
    expect(download.headers.get('content-disposition')).toMatch(/^attachment/)
    expect((await call(`/files/${file.id}`, undefined, 'DELETE')).status).toBe(204)
    expect((await call('/issues/APP-1/files')).body.data).toEqual([])
    expect((await call(`/files/${file.id}`)).body.error.code).toBe('not_found')
    expect((await upload('', 'x')).status).toBe(400)
  })

  it('lets Claude read files and write one', async () => {
    const { organizationId, send, upload } = await start()
    const { user } = (await send('/auth/get-session')).body
    const actor = { id: user.id, name: user.name, organizationId, agent: null }
    const { database } = app
    const tools = await openTools({
      database,
      storage: app.services.storage,
      address: 'http://localhost:5173',
      actor,
    })
    const use = (name: string, input: unknown) => tools.run({ id: name, name, input })
    const pdf = await (await upload('report.pdf', '%PDF-1.7')).json()
    const other = await (await upload('model.psd', '8BPS\0')).json()

    const written = await use('add_file', { issue: 'APP-1', name: 'prices.csv', text: 'dock,42' })
    expect(written.is_error).toBe(false)
    const issue = JSON.stringify((await use('read_issue', { issue: 'APP-1' })).content)
    for (const name of ['report.pdf', 'model.psd', 'prices.csv']) expect(issue).toContain(name)

    const data = Buffer.from('%PDF-1.7').toString('base64')
    expect((await use('read_file', { file: pdf.id })).content).toEqual([
      { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data } },
    ])
    const [, id] = JSON.stringify(written.content).match(/([0-9a-f-]{36})/) ?? []
    expect((await use('read_file', { file: id })).content).toEqual([
      { type: 'text', text: 'dock,42' },
    ])
    expect((await use('read_file', { file: other.id })).is_error).toBe(true)
    await tools.close()
  })
})

describe('without storage', () => {
  it('says there is no place for files', async () => {
    const plain = await startTestApp()
    const { cookie, send, createIssue } = await startTeam(plain)
    expect((await send('/file-options')).body).toEqual({ maxMegabytes: null })
    const { id } = await createIssue({ title: 'No files' })
    const body = new Uint8Array([1])
    const refused = await plain.sendBytes(`/api/issues/${id}/files?name=a.txt`, '', body, cookie)
    expect(refused.status).toBe(422)
    await plain.stop()
  })
})
