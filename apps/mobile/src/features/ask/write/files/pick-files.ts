import { getDocumentAsync } from 'expo-document-picker'
import { pickPhotos } from '../../../../shared/picture/photos.ts'
import type { PickedFile } from './prepare-file.ts'

async function pickPictures(): Promise<PickedFile[]> {
  const photos = await pickPhotos()
  return photos.map(({ uri, mimeType = 'image/jpeg' }, index) => ({
    uri,
    name: `Photo ${index + 1}.${mimeType.replace('image/', '').replace('jpeg', 'jpg')}`,
    type: mimeType,
  }))
}

async function pickDocuments(): Promise<PickedFile[]> {
  const { assets } = await getDocumentAsync({ multiple: true, copyToCacheDirectory: true })
  return (assets ?? []).map(({ uri, name, mimeType = '' }) => ({ uri, name, type: mimeType }))
}

export const filePickers = { photos: pickPictures, files: pickDocuments }

export type FilePlace = keyof typeof filePickers
