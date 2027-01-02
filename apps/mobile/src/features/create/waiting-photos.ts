// Pictures for a new issue wait on the phone and are sent with it, so switching teams never leaves one in the wrong team.
// The phone may empty the folder a picture was picked into, so a waiting issue keeps its own copies, known by name only.
// Until then they get a stand-in address, so the length of the text can be checked.
import type { Client } from '@tracker/client'
import { randomUUID } from 'expo-crypto'
import { Directory, File } from 'expo-file-system'
import { z } from 'zod'
import { checkPhoto, type Photo, sendPhoto } from '../../shared/picture/photos.ts'
import type { Block, Row } from '../../shared/writing/rows/rows.ts'

const waitingPhoto = z.object({
  uri: z.string(),
  width: z.number(),
  height: z.number(),
  mimeType: z.string().optional(),
})

const findPhotos = (folder: Directory, issueId: string) => new Directory(folder, 'photos', issueId)

const readPhoto = ({ block }: Row) =>
  block.type === 'imageBlock' ? waitingPhoto.safeParse(block.attrs).data : undefined

const replacePhoto = (row: Row, attrs: Block['attrs']) => ({
  ...row,
  block: { ...row.block, attrs },
})

export const holdPhotos = async (photos: Photo[]): Promise<Block[]> =>
  photos.map((photo) => {
    checkPhoto(photo, new File(photo.uri).size)
    const { uri, width, height, mimeType } = photo
    return { type: 'imageBlock', attrs: { uri, width, height, mimeType } }
  })

export const standInForPhotos = (rows: Row[]) =>
  rows.map((row) => {
    const photo = readPhoto(row)
    return photo ? replacePhoto(row, { ...photo, imageId: randomUUID() }) : row
  })

export function keepPhotos(folder: Directory, issueId: string, rows: Row[]) {
  const photos = findPhotos(folder, issueId)
  return rows.map((row) => {
    const photo = readPhoto(row)
    if (!photo) return row
    photos.create({ idempotent: true, intermediates: true })
    const picked = new File(photo.uri)
    const name = `${row.id}${picked.extension}`
    picked.copySync(new File(photos, name), { overwrite: true })
    return replacePhoto(row, { ...photo, uri: name })
  })
}

export const sendPhotos = (
  api: Client,
  folder: Directory,
  { id, teamId, rows }: { id: string; teamId: string; rows: Row[] },
) =>
  Promise.all(
    rows.map(async (row) => {
      const photo = readPhoto(row)
      if (!photo) return row
      const { uri } = new File(findPhotos(folder, id), photo.uri)
      return replacePhoto(row, await sendPhoto(api, { teamId }, { ...photo, uri }))
    }),
  )

export function dropPhotos(folder: Directory, issueId: string) {
  const photos = findPhotos(folder, issueId)
  if (photos.exists) photos.delete()
}
