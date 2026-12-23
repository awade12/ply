// Boards write with Excalidraw's fonts. They're served with the app, so opening a board never
// contacts another website. The version is in the address, so browsers can keep them.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Plugin } from 'vite'

const root = join(import.meta.dirname, '../node_modules/@excalidraw/excalidraw')
const folder = join(root, 'dist/prod/fonts')
const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const address = `assets/board-${version}/`

export function boardFonts(): Plugin {
  return {
    name: 'board-fonts',
    config: () => ({ define: { 'import.meta.env.BOARD_FILES': JSON.stringify(`/${address}`) } }),
    generateBundle() {
      for (const file of readdirSync(folder, { recursive: true, encoding: 'utf8' })) {
        if (!file.endsWith('.woff2')) continue
        const fileName = `${address}fonts/${file.replaceAll('\\', '/')}`
        this.emitFile({ type: 'asset', fileName, source: readFileSync(join(folder, file)) })
      }
    },
    configureServer(server) {
      server.middlewares.use(`/${address}fonts`, (request, response, next) => {
        const file = decodeURIComponent(request.url?.split('?')[0] ?? '')
        if (!/^\/\w+\/[\w-]+\.woff2$/.test(file)) return next()
        response.setHeader('Content-Type', 'font/woff2')
        response.end(readFileSync(join(folder, file)))
      })
    },
  }
}
