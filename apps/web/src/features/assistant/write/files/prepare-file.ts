// Big pictures are made smaller before they're sent, and kinds Claude can't see become ones it can.
// A drawing in SVG stays as it is, because Claude reads it as text.
import type { ChatFile } from '@tracker/contract'
import { readDataUrl } from '../../../../shared/file/read-data-url.ts'

export type ChosenFile = ChatFile & { id: string; preview?: string }

const longestSide = 2000
const largestPicture = 5 * 1024 * 1024
const knownTypes = ['image/png', 'image/jpeg', 'image/gif', 'image/webp']

const canBeSeen = (type: string) => type.startsWith('image/') && type !== 'image/svg+xml'

async function drawPicture(bitmap: ImageBitmap, type: string) {
  const scale = Math.min(1, longestSide / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  const context = canvas.getContext('2d')
  if (!context) return undefined
  context.imageSmoothingQuality = 'high'
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  const write = (as: string) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, as, 0.9))
  const drawn = await write(type === 'image/jpeg' ? type : 'image/png')
  return drawn && drawn.size > largestPicture ? await write('image/jpeg') : drawn
}

async function preparePicture(file: File) {
  const bitmap = await createImageBitmap(file).catch(() => undefined)
  if (!bitmap) throw new Error(`${file.name} can’t be opened`)
  const isFine =
    knownTypes.includes(file.type) &&
    file.size <= largestPicture &&
    Math.max(bitmap.width, bitmap.height) <= longestSide
  const picture = isFine ? file : await drawPicture(bitmap, file.type)
  bitmap.close()
  if (!picture) throw new Error(`${file.name} can’t be opened`)
  return picture
}

export async function prepareFile(file: File): Promise<ChosenFile> {
  if (file.size === 0) throw new Error(`${file.name} is empty`)
  const isPicture = canBeSeen(file.type)
  const address = await readDataUrl(isPicture ? await preparePicture(file) : file).catch(
    (error) => {
      throw error instanceof Error ? error : new Error(`${file.name} can’t be opened`)
    },
  )
  return {
    id: crypto.randomUUID(),
    name: file.name,
    data: address.slice(address.indexOf(',') + 1),
    preview: isPicture ? address : undefined,
  }
}
