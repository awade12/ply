import type { ExcalidrawElement } from '@excalidraw/excalidraw/element/types'
import type { AppState } from '@excalidraw/excalidraw/types'
import { readStyle, type Style } from '../look/read-style.ts'

export type Picked = 'none' | 'note' | 'issue' | 'drawing'
type Things = {
  count: number
  noteCount: number
  isGrouped: boolean
  isLocked: boolean
  hasLocked: boolean
  canCrop: boolean
}
export type Look = { tool: string; picked: Picked; zoom: number; style: Style; things: Things }

export const isNote = (element: ExcalidrawElement) => element.customData?.isNote === true

export function readIssueId({ customData }: ExcalidrawElement) {
  return typeof customData?.issueId === 'string' ? customData.issueId : undefined
}

function describePicked(things: ExcalidrawElement[]): Picked {
  if (things.length === 0) return 'none'
  if (things.every(isNote)) return 'note'
  return things.every(readIssueId) ? 'issue' : 'drawing'
}

export function readLook(elements: readonly ExcalidrawElement[], state: AppState): Look {
  const picked = elements.filter(({ id, isDeleted }) => !isDeleted && state.selectedElementIds[id])
  const things = picked.filter((element) => !(element.type === 'text' && element.containerId))
  const drawn = things.filter((element) => !readIssueId(element))
  const ids = new Set(drawn.map(({ id }) => id))
  const labels = elements.filter(
    (one) => one.type === 'text' && !one.isDeleted && ids.has(one.containerId ?? ''),
  )
  const written = new Set(
    labels.flatMap((one) => (one.type === 'text' && one.text.trim() ? [one.containerId] : [])),
  )
  const kind = describePicked(things)
  const { type, customType } = state.activeTool
  return {
    tool: type === 'custom' ? (customType ?? type) : type,
    picked: kind,
    zoom: Math.round(state.zoom.value * 100),
    style: readStyle([...drawn, ...labels], state, kind === 'note'),
    things: {
      count: things.length,
      noteCount: things.filter((one) => isNote(one) && written.has(one.id)).length,
      isGrouped: Object.values(state.selectedGroupIds).some(Boolean),
      isLocked: things.length > 0 && things.every(({ locked }) => locked),
      hasLocked: elements.some(({ locked, isDeleted }) => locked && !isDeleted),
      canCrop: things.length === 1 && things[0]?.type === 'image',
    },
  }
}

export const isSameLook = (one: Look, other: Look) => JSON.stringify(one) === JSON.stringify(other)
