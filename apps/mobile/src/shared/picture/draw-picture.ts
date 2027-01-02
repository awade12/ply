// Big pictures are made smaller before they're sent, and kinds a browser can't show, like HEIC, become ones it can.
import { File } from 'expo-file-system'
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'
import type { Photo } from './photos.ts'

const longestSide = 2000
const largestPicture = 5 * 1024 * 1024
const knownTypes = ['image/png', 'image/jpeg', 'image/gif', 'image/webp']

export async function drawPicture(uri: string, type: string): Promise<Photo> {
  const picture = await ImageManipulator.manipulate(uri).renderAsync()
  const isLong = Math.max(picture.width, picture.height) > longestSide
  if (!isLong && knownTypes.includes(type) && new File(uri).size <= largestPicture) {
    return { uri, width: picture.width, height: picture.height, mimeType: type }
  }
  const side = picture.width > picture.height ? 'width' : 'height'
  const smaller = isLong
    ? await ImageManipulator.manipulate(picture)
        .resize({ [side]: longestSide })
        .renderAsync()
    : picture
  if (type === 'image/png') {
    const drawn = await smaller.saveAsync({ format: SaveFormat.PNG })
    if (new File(drawn.uri).size <= largestPicture) return { ...drawn, mimeType: type }
  }
  const drawn = await smaller.saveAsync({ format: SaveFormat.JPEG, compress: 0.9 })
  return { ...drawn, mimeType: 'image/jpeg' }
}
