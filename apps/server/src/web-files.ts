// Built files carry a hash in their name, so browsers can keep them forever. The page itself is always checked.
// The docs for agents are built with an example address, which becomes this server's own.
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { serveStatic } from '@hono/node-server/serve-static'
import { type Context, Hono } from 'hono'

const exampleAddress = 'https://ply.example.com'

const keepForever = (_path: string, context: Context) =>
  context.header('Cache-Control', 'public, max-age=31536000, immutable')

const alwaysCheck = (_path: string, context: Context) => context.header('Cache-Control', 'no-cache')

export function createWebRoutes(root: string, appUrl: string) {
  async function sendDocs(context: Context) {
    const text = await readFile(join(root, context.req.path), 'utf8').catch(() => undefined)
    if (text === undefined) return context.text('Not found. Every page is in /llms.txt', 404)
    const type = context.req.path.endsWith('.md') ? 'text/markdown' : 'text/plain'
    return context.body(text.replaceAll(exampleAddress, new URL(appUrl).origin), 200, {
      'Content-Type': `${type}; charset=utf-8`,
      'Cache-Control': 'no-cache',
    })
  }

  return new Hono()
    .use('/assets/*', serveStatic({ root, onFound: keepForever }))
    .all('/assets/*', (context) => context.text('Not found', 404))
    .get('/docs/:file{[a-z-]+\\.md}', sendDocs)
    .get('/llms.txt', sendDocs)
    .get('/llms-full.txt', sendDocs)
    .use(serveStatic({ root, onFound: alwaysCheck }))
    .get('*', serveStatic({ root, path: 'index.html', onFound: alwaysCheck }))
}
