// Pictures are kept as files of the board. A drawing only holds their ids.
import type { ExcalidrawElement } from '@excalidraw/excalidraw/element/types'
import type { BinaryFileData, BinaryFiles, DataURL } from '@excalidraw/excalidraw/types'
import { isImageType } from '@tracker/contract'
import { readDataUrl } from '../../../shared/file/read-data-url.ts'

export async function loadPictures(elements: readonly ExcalidrawElement[], known: BinaryFiles) {
  const wanted = elements.flatMap((element) =>
    element.type === 'image' && !element.isDeleted && element.fileId && !known[element.fileId]
      ? [element.fileId]
      : [],
  )
  const loaded = await Promise.all(
    [...new Set(wanted)].map(async (id): Promise<BinaryFileData | undefined> => {
      const response = await fetch(`/api/images/${id}`)
      if (!response.ok) return undefined
      const blob = await response.blob()
      if (!isImageType(blob.type)) return undefined
      return {
        id,
        dataURL: (await readDataUrl(blob)) as DataURL,
        mimeType: blob.type,
        created: Date.now(),
      }
    }),
  )
  return loaded.filter((file) => file !== undefined)
}
