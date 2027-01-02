// The share button leaves things in a folder that is emptied here, so pictures are copied out first.
// Links aren't visited: what's behind one is the person's business. Expo Go has no share button, so there this does nothing.

import { isRunningInExpoGo } from 'expo'
import { randomUUID } from 'expo-crypto'
import { Directory, File, Paths } from 'expo-file-system'
import { drawPicture } from '../../shared/picture/draw-picture.ts'
import { holdPhotos } from '../create/waiting-photos.ts'
import { readShared } from './read-shared.ts'

function copyPicture(uri: string) {
  const folder = new Directory(Paths.cache, 'shared')
  folder.create({ idempotent: true, intermediates: true })
  const shared = new File(uri)
  const copy = new File(folder, `${randomUUID()}${shared.extension}`)
  shared.copySync(copy)
  return copy.uri
}

export async function takeShared() {
  if (isRunningInExpoGo()) return undefined
  const { clearSharedPayloads, getSharedPayloads } = await import('expo-sharing')
  const shared = getSharedPayloads()
  if (shared.length === 0) return undefined
  try {
    const pictures = shared
      .filter(({ shareType }) => shareType === 'image')
      .map(({ value, mimeType = '' }) => ({ uri: copyPicture(value), mimeType }))
    clearSharedPayloads()
    const photos = await Promise.all(
      pictures.map(({ uri, mimeType }) => drawPicture(uri, mimeType)),
    )
    const { title, blocks } = readShared(shared)
    return { title, blocks: [...blocks, ...(await holdPhotos(photos))] }
  } catch (error) {
    clearSharedPayloads()
    throw error
  }
}
