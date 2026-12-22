// The app sends other people's code and fonts to every browser, and their licences ask to go with it.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Plugin } from 'vite'

const root = join(import.meta.dirname, '../../..')

type Package = { name: string; version: string; license?: string; text: string }

function findPackageFolder(file: string) {
  const inPackage = /^(.*\/node_modules\/(?:@[^/]+\/)?[^/]+)\//.exec(file.replaceAll('\\', '/'))
  return inPackage?.[1]
}

function readPackage(folder: string): Package {
  const { name, version, license } = JSON.parse(readFileSync(join(folder, 'package.json'), 'utf8'))
  const file = readdirSync(folder).find((each) => /^(licen[cs]e|copying)/i.test(each))
  return { name, version, license, text: file ? readFileSync(join(folder, file), 'utf8') : '' }
}

function listFonts() {
  const { dependencies } = JSON.parse(
    readFileSync(join(import.meta.dirname, '../package.json'), 'utf8'),
  )
  return Object.keys(dependencies)
    .filter((name) => name.startsWith('@fontsource'))
    .map((name) => join(import.meta.dirname, '../node_modules', name))
}

function describePackage({ name, version, license, text }: Package) {
  return `## ${name} ${version}\n\n${license ?? 'See its own page'}\n\n${text.trim()}`.trim()
}

export function licences(): Plugin {
  return {
    name: 'licences',
    generateBundle(_options, bundle) {
      const files = Object.values(bundle).flatMap((part) =>
        part.type === 'chunk' ? Object.keys(part.modules) : [],
      )
      const folders = files.flatMap((file) => findPackageFolder(file) ?? [])
      const packages = new Map(
        [...new Set([...folders, ...listFonts()])]
          .filter((folder) => existsSync(join(folder, 'package.json')))
          .map(readPackage)
          .map((each) => [each.name, each]),
      )
      const others = [...packages.values()]
        .sort((one, other) => one.name.localeCompare(other.name))
        .map(describePackage)
      const own = readFileSync(join(root, 'LICENSE.md'), 'utf8').replace(/^# /, '## Ply: ')
      const intro = '# Licences\n\nPly’s own licence, then those of the work it includes.'
      const source = [intro, own.trim(), ...others].join('\n\n')
      this.emitFile({ type: 'asset', fileName: 'licences.md', source: `${source}\n` })
    },
  }
}
