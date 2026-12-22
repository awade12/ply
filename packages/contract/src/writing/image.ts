// Pictures are written in Markdown on a line of their own: ![caption](/api/images/id "800x600").
import { z } from 'zod'

export const imageTypes = [
  'image/png',
  'image/jpeg',
  'image/gif',
  'image/webp',
  'image/avif',
] as const
export const maxImageBytes = 10 * 1024 * 1024

export type ImageType = (typeof imageTypes)[number]

export const isImageType = (type: string): type is ImageType =>
  imageTypes.some((known) => known === type)

const imageLine =
  /^!\[([^\]\n]*)\]\(\/api\/images\/([0-9a-f-]{36})(?: "(\d+)x(\d+)")?\)[ \t]*(?:\n+|$)/

export function readImageLine(text: string) {
  const [raw, caption, imageId, width, height] = text.match(imageLine) ?? []
  if (!raw) return undefined
  const size = width && height ? { width: Number(width), height: Number(height) } : {}
  return { raw, attrs: { imageId, caption: caption || null, ...size } }
}

const imageFacts = z.object({
  imageId: z.string(),
  caption: z.string().nullish(),
  width: z.coerce.number().int().nullish(),
  height: z.coerce.number().int().nullish(),
})

export function writeImageLine(attrs: unknown) {
  const { imageId, caption, width, height } = imageFacts.parse(attrs)
  const size = width && height ? ` "${width}x${height}"` : ''
  return `![${(caption ?? '').replace(/[[\]\n]/g, ' ')}](/api/images/${imageId}${size})`
}
