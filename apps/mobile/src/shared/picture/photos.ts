import { type Client, readJson } from '@tracker/client'
import { isImageType, maxImageBytes } from '@tracker/contract'
import {
  type ImagePickerAsset,
  launchImageLibraryAsync,
  UIImagePickerPreferredAssetRepresentationMode,
} from 'expo-image-picker'

const maxPhotos = 6

export type Photo = Pick<ImagePickerAsset, 'uri' | 'width' | 'height' | 'mimeType'>
export type PhotoPlace = { teamId: string } | { documentId: string }

export async function pickPhotos(): Promise<Photo[]> {
  const { assets } = await launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: true,
    selectionLimit: maxPhotos,
    quality: 0.8,
    preferredAssetRepresentationMode: UIImagePickerPreferredAssetRepresentationMode.Compatible,
  })
  return assets ?? []
}

export function checkPhoto({ mimeType = '' }: Pick<Photo, 'mimeType'>, size: number) {
  if (!isImageType(mimeType)) throw new Error("One of these pictures is a kind Ply can't show.")
  if (size > maxImageBytes) throw new Error('Pictures can be up to 10 MB.')
}

export async function sendPhoto(api: Client, place: PhotoPlace, photo: Photo) {
  const { uri, width, height, mimeType = '' } = photo
  const body = await (await fetch(uri)).arrayBuffer()
  checkPhoto(photo, body.byteLength)
  const options = { headers: { 'content-type': mimeType }, init: { body } }
  const { id } =
    'teamId' in place
      ? await readJson(api.teams[':teamId'].images.$post({ param: place }, options))
      : await readJson(api.documents[':documentId'].images.$post({ param: place }, options))
  return { imageId: id, width, height, caption: null }
}
