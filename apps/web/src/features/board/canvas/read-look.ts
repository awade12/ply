import type { ExcalidrawElement } from '@excalidraw/excalidraw/element/types'
import type { AppState } from '@excalidraw/excalidraw/types'
import { readStyle, type Style } from '../look/read-style.ts'

export type Picked = 'none' | 'note' | 'drawing'
type Things = {
  count: number
  isGrouped: boolean
  isLocked: boolean
  hasLocked: boolean
  canCrop: boolean
}
export type Look = { tool: string; picked: Picked; zoom: number; style: Style; things: Things }

export const isNote = (element: ExcalidrawElement) => element.customData?.isNote === true

export function readLook(elements: readonly ExcalidrawElement[], state: AppState): Look {
  const picked = elements.filter(({ id, isDeleted }) => !isDeleted && state.selectedElementIds[id])
  const things = picked.filter((element) => !(element.type === 'text' && element.containerId))
  const drawings = things.filter((element) => !isNote(element))
  const ids = new Set(things.map(({ id }) => id))
  const labels = elements.filter(
    (one) => one.type === 'text' && !one.isDeleted && ids.has(one.containerId ?? ''),
  )
  const isForNote = things.length > 0 && drawings.length === 0
  const { type, customType } = state.activeTool
  return {
    tool: type === 'custom' ? (customType ?? type) : type,
    picked: picked.length === 0 ? 'none' : drawings.length > 0 ? 'drawing' : 'note',
    zoom: Math.round(state.zoom.value * 100),
    style: readStyle([...things, ...labels], state, isForNote),
    things: {
      count: things.length,
      isGrouped: Object.values(state.selectedGroupIds).some(Boolean),
      isLocked: things.length > 0 && things.every(({ locked }) => locked),
      hasLocked: elements.some(({ locked, isDeleted }) => locked && !isDeleted),
      canCrop: things.length === 1 && things[0]?.type === 'image',
    },
  }
}

export const isSameLook = (one: Look, other: Look) => JSON.stringify(one) === JSON.stringify(other)
