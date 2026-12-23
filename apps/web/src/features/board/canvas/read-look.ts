import type { ExcalidrawElement } from '@excalidraw/excalidraw/element/types'
import type { AppState } from '@excalidraw/excalidraw/types'

export type Picked = 'none' | 'note' | 'drawing'
export type Look = { tool: string; picked: Picked; zoom: number }

export const isNote = (element: ExcalidrawElement) => element.customData?.isNote === true

export function readLook(elements: readonly ExcalidrawElement[], state: AppState): Look {
  const picked = elements.filter(({ id, isDeleted }) => !isDeleted && state.selectedElementIds[id])
  const drawings = picked.filter(
    (element) => !isNote(element) && !(element.type === 'text' && element.containerId),
  )
  const { type, customType } = state.activeTool
  return {
    tool: type === 'custom' ? (customType ?? type) : type,
    picked: picked.length === 0 ? 'none' : drawings.length > 0 ? 'drawing' : 'note',
    zoom: Math.round(state.zoom.value * 100),
  }
}

export const isSameLook = (one: Look, other: Look) =>
  one.tool === other.tool && one.picked === other.picked && one.zoom === other.zoom
