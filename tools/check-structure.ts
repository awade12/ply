// Fails when a file or folder breaks the size, naming or comment rules.
import { readdirSync, readFileSync } from 'node:fs'
import { extname, join, relative } from 'node:path'

const root = join(import.meta.dirname, '..')
const maxLines = 500
const maxFiles = 5
const skippedFolders = new Set(['node_modules', 'dist', 'migrations', 'changelog', 'ios'])
const placedByExpo = new Set(['expo-env.d.ts', 'eas.json'])
const codeExtensions = new Set(['.ts', '.tsx', '.css'])
const fileName = /^(_{0,2}|\+|\$)[a-z0-9]+([.-][a-z0-9$]+)*$/
const commentLine = /^\s*(\/\/|\/\*|\{\/\*)/
const trailingComment = /[;,){}\]\w'"]\s+\/\/\s/

const problems: string[] = []

function checkFile(path: string, name: string) {
  const place = relative(root, path)
  if (!fileName.test(name)) problems.push(`${place}: use lowercase-with-dashes`)
  const lines = readFileSync(path, 'utf8').split('\n')
  if (lines.length > maxLines) problems.push(`${place}: ${lines.length} lines, limit ${maxLines}`)

  let codeStarted = false
  for (const [index, line] of lines.entries()) {
    const isComment = commentLine.test(line) || /^\s*\*/.test(line)
    if (codeStarted && (commentLine.test(line) || trailingComment.test(line))) {
      problems.push(`${place}:${index + 1}: comments belong at the top of the file`)
    }
    if (line.trim() && !isComment) codeStarted = true
  }
}

function checkFolder(folder: string) {
  const entries = readdirSync(folder, { withFileTypes: true }).filter(
    ({ name }) => !name.startsWith('.') && !name.includes('.gen.') && !placedByExpo.has(name),
  )
  const files = entries.filter((entry) => entry.isFile())
  if (folder !== root && files.length > maxFiles) {
    problems.push(`${relative(root, folder)}: ${files.length} files, limit ${maxFiles}`)
  }
  for (const file of files) {
    if (codeExtensions.has(extname(file.name))) checkFile(join(folder, file.name), file.name)
  }
  for (const entry of entries) {
    if (entry.isDirectory() && !skippedFolders.has(entry.name)) {
      checkFolder(join(folder, entry.name))
    }
  }
}

checkFolder(root)
if (problems.length > 0) {
  console.error(problems.join('\n'))
  process.exit(1)
}
console.log('Structure is good')
