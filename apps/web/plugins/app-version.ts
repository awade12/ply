// Puts version.json next to the app. Open pages read it again to find out that a newer build is online.
// The build is named after the files in it, so building the same code twice doesn't count as new.
import { createHash } from 'node:crypto'
import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import type { Plugin } from 'vite'

const folder = join(import.meta.dirname, '../../../changelog')
const fileName = 'version.json'
const buildLength = 12
const inOrder = new Intl.Collator('en', { numeric: true })

function readNewestVersion() {
  const versions = readdirSync(folder).flatMap((name) => name.match(/^\d+\.\d+(?=\.md$)/) ?? [])
  const newest = versions.sort(inOrder.compare).at(-1)
  if (!newest) throw new Error('The changelog has no version')
  return newest
}

const describeBuild = (version: string, build: string) =>
  JSON.stringify({ version, build, builtAt: new Date().toISOString() })

export function appVersion(): Plugin {
  return {
    name: 'app-version',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const version = readNewestVersion()
      const assets = Object.keys(bundle).filter((name) => name.startsWith('assets/'))
      const hash = createHash('sha256').update([version, ...assets.sort()].join('\n'))
      const build = hash.digest('hex').slice(0, buildLength)
      this.emitFile({ type: 'asset', fileName, source: describeBuild(version, build) })
    },
    configureServer(server) {
      const text = describeBuild(readNewestVersion(), 'development')
      server.middlewares.use(`/${fileName}`, (_request, response) => {
        response.setHeader('Content-Type', 'application/json')
        response.end(text)
      })
    },
  }
}
