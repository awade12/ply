// Each version has a file like changelog/1.2.md with a title, then its release date.
// Only the newest version can be waiting for its release.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const folder = join(import.meta.dirname, '..', 'changelog')
const waiting = 'Not released yet'
const versionFile = /^(\d+)\.(\d+)\.md$/
const problems: string[] = []

function isReleaseLine(line = '') {
  const day = line.match(/^Released (\d{4}-\d{2}-\d{2})$/)?.[1]
  const time = Date.parse(day ?? '')
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(day ?? '')
}

function readVersion(name: string) {
  const [, major, minor] = name.match(versionFile) ?? []
  if (!major || !minor) {
    problems.push(`changelog/${name}: name it after its version, like 1.2.md`)
    return []
  }
  const [title, , release] = readFileSync(join(folder, name), 'utf8').split('\n')
  if (title !== `# ${major}.${minor}`) {
    problems.push(`changelog/${name}: start with "# ${major}.${minor}"`)
  }
  if (release !== waiting && !isReleaseLine(release)) {
    problems.push(`changelog/${name}: line 3 must be "${waiting}" or "Released 2026-01-31"`)
  }
  return [{ name, major: Number(major), minor: Number(minor), isWaiting: release === waiting }]
}

const versions = readdirSync(folder)
  .filter((name) => !name.startsWith('.'))
  .flatMap(readVersion)
  .sort((one, other) => other.major - one.major || other.minor - one.minor)

for (const { name, isWaiting } of versions.slice(1)) {
  if (isWaiting) problems.push(`changelog/${name}: give it a release date, a newer version exists`)
}

if (problems.length > 0) {
  console.error(problems.join('\n'))
  process.exit(1)
}
console.log('Changelog is good')
