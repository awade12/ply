// Only kinds that can't run anything in the page open in the browser. The rest, like HTML and SVG, are always downloaded.
import type { Storage } from './storage.ts'

const typesByEnding: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  avif: 'image/avif',
  mp4: 'video/mp4',
  mov: 'video/quicktime',
  webm: 'video/webm',
  mp3: 'audio/mpeg',
  m4a: 'audio/mp4',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  pdf: 'application/pdf',
  txt: 'text/plain',
}

const openTypes = new Set(Object.values(typesByEnding))
const unknownType = 'application/octet-stream'
const sayNothing = new Set(['', unknownType, 'application/x-www-form-urlencoded'])
const partOfFile = /^bytes=(\d+-\d*|-\d+)$/

export function findFileType(name: string, claimed: string) {
  const type = claimed.split(';')[0]?.trim().toLowerCase() ?? ''
  if (!sayNothing.has(type)) return type.slice(0, 200)
  const ending = name.split('.').at(-1)?.toLowerCase() ?? ''
  return Object.hasOwn(typesByEnding, ending) ? (typesByEnding[ending] ?? unknownType) : unknownType
}

const writeName = (name: string) =>
  encodeURIComponent(name).replace(/['()*]/g, (sign) => `%${sign.charCodeAt(0).toString(16)}`)

type StoredFile = { id: string; name: string; type: string }

export async function sendFile(
  storage: Storage,
  { id, name, type }: StoredFile,
  { range, isDownload }: { range?: string; isDownload: boolean },
) {
  const stored = await storage.open(id, range && partOfFile.test(range) ? range : undefined)
  const canOpen = openTypes.has(type)
  const way = canOpen && !isDownload ? 'inline' : 'attachment'
  const headers = new Headers({
    'content-type': canOpen ? type : unknownType,
    'content-disposition': `${way}; filename*=UTF-8''${writeName(name)}`,
    'content-security-policy':
      type === 'application/pdf'
        ? "default-src 'none'; object-src 'self'"
        : "default-src 'none'; img-src 'self'; media-src 'self'; style-src 'unsafe-inline'; sandbox",
    'cache-control': 'private, max-age=31536000, immutable, no-transform',
    'accept-ranges': 'bytes',
  })
  for (const header of ['content-length', 'content-range']) {
    const value = stored.headers.get(header)
    if (value) headers.set(header, value)
  }
  return new Response(stored.status === 416 ? null : stored.body, {
    status: stored.status,
    headers,
  })
}
