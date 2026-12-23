import { eq, issue, issueFile } from '@tracker/database'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { purgeFiles } from '../../src/file/purge-files.ts'
import { startTeam } from '../change/start-team.ts'
import { startTestApp, type TestApp } from '../support.ts'
import { startStorage } from './start-storage.ts'

const text = (words: string) => new Uint8Array(Buffer.from(words))
const twoDaysAgo = () => new Date(Date.now() - 2 * 86_400_000)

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

async function startIssue() {
  const team = await startTeam(app)
  const created = await team.createIssue({ title: 'Sign the contract' })
  const add = async (name: string, type: string, body = text('hello'), as = team.cookie) => {
    const path = `/api/issues/${created.id}/files?name=${encodeURIComponent(name)}`
    const response = await app.sendBytes(path, type, body, as)
    return { status: response.status, body: await response.json() }
  }
  const open = (id: string, headers = {}, as = team.cookie) =>
    app.request(`http://localhost:5173/api/files/${id}`, { headers: { cookie: as, ...headers } })
  const listNames = async () => {
    const { files } = await team.readIssue(created.number)
    return files.map(({ name }: { name: string }) => name)
  }
  return { ...team, issue: created, add, open, listNames }
}

describe('files on issues', () => {
  it('keeps a file and gives it back', async () => {
    const { add, open, readIssue, issue: made } = await startIssue()
    const added = await add('Lease (final) é.pdf', 'application/pdf')
    expect(added.status).toBe(201)
    const { files, events } = await readIssue(made.number)
    expect(files).toMatchObject([{ name: 'Lease (final) é.pdf', type: 'application/pdf', size: 5 }])
    expect(events.at(-1)).toMatchObject({
      kind: 'file-added',
      detail: { name: 'Lease (final) é.pdf' },
    })
    const opened = await open(added.body.id)
    expect(await opened.text()).toBe('hello')
    expect(opened.headers.get('content-type')).toBe('application/pdf')
    expect(opened.headers.get('content-disposition')).toBe(
      "inline; filename*=UTF-8''Lease%20%28final%29%20%C3%A9.pdf",
    )
  })

  it('sends one part of a video, so people can skip ahead', async () => {
    const { add, open } = await startIssue()
    const { body } = await add('ride.mp4', '')
    const part = await open(body.id, { range: 'bytes=1-3' })
    expect(part.status).toBe(206)
    expect(part.headers.get('content-range')).toBe('bytes 1-3/5')
    expect(part.headers.get('content-type')).toBe('video/mp4')
    expect(await part.text()).toBe('ell')
  })

  it('never lets a file run as a page of Ply', async () => {
    const { add, open } = await startIssue()
    for (const [name, type] of [
      ['page.html', 'text/html'],
      ['drawing.svg', 'image/svg+xml'],
    ] as const) {
      const { body } = await add(name, type)
      const { headers } = await open(body.id)
      expect(headers.get('content-type')).toBe('application/octet-stream')
      expect(headers.get('content-disposition')).toMatch(/^attachment/)
      expect(headers.get('content-security-policy')).toContain('sandbox')
      expect(headers.get('x-content-type-options')).toBe('nosniff')
    }
  })

  it('hides files from people outside the workspace', async () => {
    const { add, open } = await startIssue()
    const { body } = await add('secret.txt', 'text/plain')
    const stranger = await app.signIn('Mallory')
    expect((await open(body.id, {}, stranger.cookie)).status).toBe(404)
    expect((await open(body.id, {}, '')).status).toBe(401)
    expect((await add('mine.txt', 'text/plain', text('x'), stranger.cookie)).status).toBe(404)
    const remove = await app.send(`/api/files/${body.id}`, undefined, stranger.cookie, 'DELETE')
    expect(remove.status).toBe(404)
  })

  it('refuses files that are too large or empty', async () => {
    const { add, listNames } = await startIssue()
    const large = await add('big.zip', '', new Uint8Array(1024 * 1024 + 1))
    expect(large).toMatchObject({ status: 413, body: { error: 'Files can be up to 1 MB' } })
    expect((await add('empty.txt', 'text/plain', new Uint8Array())).status).toBe(422)
    expect(await listNames()).toEqual([])
  })

  it('shows nothing when storage is down', async () => {
    const { add, listNames } = await startIssue()
    await add('first.txt', 'text/plain')
    storage.breakDown(true)
    const failed = await add('lost.txt', 'text/plain')
    storage.breakDown(false)
    expect(failed.status).toBe(503)
    expect(await listNames()).toEqual(['first.txt'])
  })

  it('brings back a removed file, and erases it a day later', async () => {
    const { add, open, send, listNames } = await startIssue()
    const { body } = await add('draft.txt', 'text/plain')
    await send(`/files/${body.id}`, undefined, 'DELETE')
    expect(await listNames()).toEqual([])
    expect((await open(body.id)).status).toBe(404)
    await send(`/files/${body.id}/restore`, undefined, 'POST')
    expect(await listNames()).toEqual(['draft.txt'])

    await send(`/files/${body.id}`, undefined, 'DELETE')
    await purgeFiles(app.services)
    expect(storage.files.has(body.id)).toBe(true)
    const isFile = eq(issueFile.id, body.id)
    await app.database.update(issueFile).set({ deletedAt: twoDaysAgo() }).where(isFile)
    expect((await send(`/files/${body.id}/restore`, undefined, 'POST')).status).toBe(404)
    await purgeFiles(app.services)
    expect(storage.files.has(body.id)).toBe(false)
    expect(await app.database.select().from(issueFile).where(isFile)).toEqual([])
  })

  it('erases the files of an issue that is gone for good', async () => {
    const { add, issue: made } = await startIssue()
    const { body } = await add('draft.txt', 'text/plain')
    await app.database.delete(issue).where(eq(issue.id, made.id))
    await purgeFiles(app.services)
    expect(storage.files.has(body.id)).toBe(false)
  })
})
