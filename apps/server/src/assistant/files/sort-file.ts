// What Claude can read by itself is recognized by its first bytes, not by its name.
// Everything else, and long text, is opened with code instead.
const longestText = 200 * 1024

const signatures = [
  { type: 'image/png', start: '\x89PNG' },
  { type: 'image/jpeg', start: '\xff\xd8\xff' },
  { type: 'image/gif', start: 'GIF8' },
  { type: 'application/pdf', start: '%PDF-' },
] as const

const readStart = (bytes: Uint8Array) => String.fromCharCode(...bytes.subarray(0, 12))

function findType(bytes: Uint8Array) {
  const start = readStart(bytes)
  if (start.startsWith('RIFF') && start.endsWith('WEBP')) return 'image/webp' as const
  return signatures.find((known) => start.startsWith(known.start))?.type
}

function readText(bytes: Uint8Array) {
  if (bytes.length > longestText || bytes.includes(0)) return undefined
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return undefined
  }
}

export function sortFile(bytes: Uint8Array) {
  const type = findType(bytes)
  if (type === 'application/pdf') return { kind: 'pdf' as const }
  if (type) return { kind: 'picture' as const, type }
  const text = readText(bytes)
  return text?.trim() ? { kind: 'text' as const, text } : { kind: 'other' as const }
}
