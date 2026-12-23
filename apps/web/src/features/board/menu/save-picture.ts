import { exportToBlob } from '@excalidraw/excalidraw'
import type { ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types'
import { readColor } from '../canvas/board-colors.ts'

const sharpness = 2

function listWanted(api: ExcalidrawImperativeAPI) {
  const elements = api.getSceneElements()
  const { selectedElementIds } = api.getAppState()
  const isPicked = (id: string | null | undefined) => Boolean(id && selectedElementIds[id])
  const picked = elements.filter(
    (one) =>
      isPicked(one.id) ||
      isPicked(one.frameId) ||
      (one.type === 'text' && isPicked(one.containerId)),
  )
  return picked.length > 0 ? picked : elements
}

export async function savePicture(api: ExcalidrawImperativeAPI, title: string) {
  const picture = await exportToBlob({
    elements: listWanted(api),
    files: api.getFiles(),
    appState: { exportBackground: true, viewBackgroundColor: readColor('canvas') },
    exportPadding: 32,
    getDimensions: (width: number, height: number) => ({
      width: width * sharpness,
      height: height * sharpness,
      scale: sharpness,
    }),
  })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(picture)
  link.download = `${title.trim() || 'Board'}.png`
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000)
}
