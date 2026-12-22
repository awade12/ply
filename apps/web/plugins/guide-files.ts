// Puts every docs page next to the app as plain Markdown, with llms.txt as the list, so agents can
// read them. The server fills in its own address, and so does this while developing.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Plugin } from 'vite'
import {
  type GuidePart,
  listForAgents,
  readGuide,
  swapAddress,
  writeForAgents,
} from '../src/features/guide/content/read-guide.ts'

const folder = join(import.meta.dirname, '../../../docs')

function buildFiles() {
  const parts: GuidePart[] = JSON.parse(readFileSync(join(folder, 'contents.json'), 'utf8'))
  const pages = readGuide(parts, (path) => readFileSync(join(folder, path), 'utf8'))
  return new Map<string, string>([
    ...pages.map((page) => [`docs/${page.name}.md`, writeForAgents(page)] as const),
    ['llms.txt', listForAgents(pages)],
    ['llms-full.txt', pages.map((page) => writeForAgents(page)).join('\n\n')],
  ])
}

export function guideFiles(): Plugin {
  return {
    name: 'guide-files',
    generateBundle() {
      for (const [fileName, source] of buildFiles()) {
        this.emitFile({ type: 'asset', fileName, source })
      }
    },
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const text = buildFiles().get(request.url?.split('?')[0]?.slice(1) ?? '')
        if (!text) return next()
        response.setHeader('Content-Type', 'text/plain; charset=utf-8')
        response.end(swapAddress(text, `http://${request.headers.host}`))
      })
    },
  }
}
