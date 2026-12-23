// Pictures are kept as files of the board. A drawing only holds their ids.
import type { ExcalidrawElement } from '@excalidraw/excalidraw/element/types'
import type { BinaryFileData, BinaryFiles, DataURL } from '@excalidraw/excalidraw/types'
import { isImageType } from '@tracker/contract'

const readDataUrl = (blob: Blob) =>
  new Promise<DataURL>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as DataURL)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })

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
      return { id, dataURL: await readDataUrl(blob), mimeType: blob.type, created: Date.now() }
    }),
  )
  return loaded.filter((file) => file !== undefined)
}
