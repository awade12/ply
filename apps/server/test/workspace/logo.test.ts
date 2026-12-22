import { logoSize, maxLogoBytes } from '@tracker/contract'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { startTeam } from '../change/start-team.ts'
import { startTestApp, type TestApp } from '../support.ts'

let app: TestApp
beforeAll(async () => {
  app = await startTestApp()
})
afterAll(() => app.stop())

function drawLogo(width = logoSize, height = logoSize, length = 60) {
  const bytes = new Uint8Array(length)
  bytes.set([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82])
  const header = new DataView(bytes.buffer)
  header.setUint32(16, width)
  header.setUint32(20, height)
  return bytes
}

async function startLogo() {
  const work = await startTeam(app)
  const path = `/workspaces/${work.organizationId}/logo`
  const upload = async (bytes = drawLogo(), cookie = work.cookie) =>
    (await app.sendBytes(`/api${path}`, 'image/png', bytes, cookie)).status
  const readLogo = async (): Promise<string | null> =>
    (await work.send('/workspaces')).body[0].logoId
  const look = async (id: string | null, cookie = work.cookie) =>
    (await app.send(`/api/images/${id}`, undefined, cookie)).status
  return { ...work, path, upload, readLogo, look }
}

it('keeps one logo for a workspace and shows it to its people only', async () => {
  const { upload, readLogo, look, send, path, addPerson } = await startLogo()
  expect(await readLogo()).toBeNull()
  expect(await upload()).toBe(201)
  const first = await readLogo()
  const theo = await addPerson('Theo')
  expect(await look(first, theo.cookie)).toBe(200)
  expect(await look(first, (await startTeam(app)).cookie)).toBe(404)

  expect(await upload()).toBe(201)
  expect(await readLogo()).not.toBe(first)
  expect(await look(first)).toBe(404)
  expect((await send(path, undefined, 'DELETE')).status).toBe(200)
  expect(await readLogo()).toBeNull()
})

it('lets only an owner or admin change the logo', async () => {
  const { upload, readLogo, send, path, addPerson } = await startLogo()
  await upload()
  const theo = await addPerson('Theo')
  const outsider = await startTeam(app)
  expect(await upload(drawLogo(), theo.cookie)).toBe(403)
  expect(await upload(drawLogo(), outsider.cookie)).toBe(404)
  expect((await send(path, undefined, 'DELETE', theo.cookie)).status).toBe(403)
  expect(await readLogo()).not.toBeNull()
})

it('refuses anything that is not a square PNG of the right size', async () => {
  const { upload, readLogo } = await startLogo()
  expect(await upload(drawLogo(logoSize, 200))).toBe(422)
  expect(await upload(drawLogo(64, 64))).toBe(422)
  expect(await upload(new TextEncoder().encode('<svg onload="alert(1)"></svg>'.repeat(3)))).toBe(
    422,
  )
  expect(await upload(drawLogo(logoSize, logoSize, maxLogoBytes + 1))).toBe(413)
  expect(await readLogo()).toBeNull()
})
