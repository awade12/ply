// A drawing in SVG stays as it is, because Claude reads it as text.
import { filesTooLarge } from '@tracker/client'
import { type ChatFile, maxChatFileBytes } from '@tracker/contract'
import { randomUUID } from 'expo-crypto'
import { File } from 'expo-file-system'
import { drawPicture } from '../../../../shared/picture/draw-picture.ts'

export type PickedFile = { uri: string; name: string; type: string }
export type ChosenFile = ChatFile & { id: string; preview?: string }

const isPicture = ({ type }: PickedFile) => type.startsWith('image/') && type !== 'image/svg+xml'
const isVideo = ({ type }: PickedFile) => type.startsWith('video/')

export async function prepareFile(picked: PickedFile): Promise<ChosenFile> {
  const { name, uri } = picked
  const { size } = new File(uri)
  if (size === 0) throw new Error(`${name} is empty`)
  if (isVideo(picked)) throw new Error('Videos can only be added in the browser for now')
  const drawn = isPicture(picked)
    ? await drawPicture(uri, picked.type).catch(() => undefined)
    : undefined
  const preview = drawn?.uri
  if (!preview && size > maxChatFileBytes) throw new Error(filesTooLarge)
  const data = await new File(preview ?? uri).base64().catch(() => {
    throw new Error(`${name} can’t be opened`)
  })
  return { id: randomUUID(), name, data, preview }
}
