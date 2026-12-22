import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { createWebRoutes } from '../src/web-files.ts'

let root: string
let app: ReturnType<typeof createWebRoutes>

beforeAll(async () => {
  root = await mkdtemp(join(tmpdir(), 'ply-web-'))
  await mkdir(join(root, 'docs'))
  await writeFile(join(root, 'index.html'), '<title>Ply</title>')
  await writeFile(join(root, 'docs/moves.md'), 'See https://ply.example.com/docs/api.md')
  await writeFile(join(root, 'llms.txt'), 'https://ply.example.com/docs/moves.md')
  await writeFile(join(root, 'version.json'), '{}')
  app = createWebRoutes(root, 'https://work.test/')
})

afterAll(() => rm(root, { recursive: true }))

test('docs are Markdown with this address in them', async () => {
  const page = await app.request('/docs/moves.md')
  expect(page.headers.get('content-type')).toBe('text/markdown; charset=utf-8')
  expect(await page.text()).toBe('See https://work.test/docs/api.md')

  const list = await app.request('/llms.txt')
  expect(list.headers.get('content-type')).toBe('text/plain; charset=utf-8')
  expect(await list.text()).toBe('https://work.test/docs/moves.md')
})

test('a missing Markdown page is not found, and other pages open the app', async () => {
  expect((await app.request('/docs/nothing.md')).status).toBe(404)
  for (const path of ['/', '/docs', '/docs/moves']) {
    expect(await (await app.request(path)).text()).toContain('<title>Ply</title>')
  }
})

test('browsers always check for a new version', async () => {
  for (const path of ['/', '/version.json']) {
    expect((await app.request(path)).headers.get('cache-control')).toBe('no-cache')
  }
})
