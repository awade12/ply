// Big pictures are made smaller before they're sent, and kinds Claude can't see become ones it can.
// A drawing in SVG stays as it is, because Claude reads it as text. Pictures nobody here can open go as files.
import type { ChatFile } from '@tracker/contract'
import { readDataUrl } from '../../../../shared/file/read-data-url.ts'
import { drawStills, isVideo } from './see/draw-stills.ts'
import { isPicture, openPicture } from './see/open-picture.ts'

export type ChosenFile = ChatFile & { id: string; preview?: string }

const longestSide = 2000
const largestPicture = 5 * 1024 * 1024
const knownTypes = ['image/png', 'image/jpeg', 'image/gif', 'image/webp']

const longestName = 180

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
  const bitmap = await openPicture(file)
  if (!bitmap) return undefined
  const isFine =
    knownTypes.includes(file.type) &&
    file.size <= largestPicture &&
    Math.max(bitmap.width, bitmap.height) <= longestSide
  const picture = isFine ? file : await drawPicture(bitmap, file.type)
  bitmap.close()
  return picture ?? undefined
}

async function prepareVideo(file: File) {
  const stills = await drawStills(file)
  if (!stills) throw new Error(`${file.name} can’t be opened here. Try it as an MP4`)
  return stills
}

export async function prepareFile(file: File): Promise<ChosenFile> {
  if (file.size === 0) throw new Error(`${file.name} is empty`)
  const stills = isVideo(file) ? await prepareVideo(file) : undefined
  const picture = stills?.picture ?? (isPicture(file) ? await preparePicture(file) : undefined)
  const address = await readDataUrl(picture ?? file).catch(() => {
    throw new Error(`${file.name} can’t be opened`)
  })
  return {
    id: crypto.randomUUID(),
    name: stills ? `${file.name.slice(0, longestName)} (${stills.about})` : file.name,
    data: address.slice(address.indexOf(',') + 1),
    preview: picture ? address : undefined,
  }
}
