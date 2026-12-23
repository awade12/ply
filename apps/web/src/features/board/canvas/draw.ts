// Undo, delete and starting to write have no function in Excalidraw, so these press their keys.
import {
  CaptureUpdateAction,
  convertToExcalidrawElements,
  newElementWith,
} from '@excalidraw/excalidraw'
import type { ExcalidrawElement } from '@excalidraw/excalidraw/element/types'
import type { ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types'
import { type BoardColor, readColor } from './board-colors.ts'
import { isNote } from './read-look.ts'

const noteSize = 160
const isMac = /mac|iphone|ipad/i.test(navigator.platform)

export function pressKey(holder: HTMLElement | null, key: string, withCommand = false) {
  const canvas = holder?.querySelector<HTMLElement>('.excalidraw')
  const command = withCommand ? { [isMac ? 'metaKey' : 'ctrlKey']: true } : {}
  const shiftKey = key === 'Z'
  canvas?.focus()
  canvas?.dispatchEvent(new KeyboardEvent('keydown', { key, shiftKey, bubbles: true, ...command }))
}

export function addNote(
  api: ExcalidrawImperativeAPI,
  place: { x: number; y: number },
  color: BoardColor,
) {
  const made = convertToExcalidrawElements([
    {
      type: 'rectangle',
      x: place.x - noteSize / 2,
      y: place.y - noteSize / 2,
      width: noteSize,
      height: noteSize,
      backgroundColor: readColor(color),
      strokeColor: 'transparent',
      fillStyle: 'solid',
      roughness: 0,
      customData: { isNote: true },
      label: {
        text: ' ',
        strokeColor: readColor('selected'),
        textAlign: 'left',
        verticalAlign: 'top',
      },
    },
  ])
  const elements = made.map((element) =>
    element.type === 'text' ? { ...element, text: '', originalText: '' } : element,
  )
  const note = elements.find(isNote)
  if (!note) return
  api.setActiveTool({ type: 'selection' })
  api.updateScene({
    elements: [...api.getSceneElementsIncludingDeleted(), ...elements],
    appState: { selectedElementIds: { [note.id]: true } },
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  })
}

export function paintPicked(api: ExcalidrawImperativeAPI, color: BoardColor) {
  const { selectedElementIds } = api.getAppState()
  const elements = api.getSceneElementsIncludingDeleted()
  const notes = new Set(elements.filter(isNote).map(({ id }) => id))
  const paint = readColor(color)
  const isPicked = (element: ExcalidrawElement) =>
    selectedElementIds[element.id] ||
    (element.type === 'text' && element.containerId && selectedElementIds[element.containerId])
  api.updateScene({
    elements: elements.map((element) => {
      if (!isPicked(element)) return element
      if (isNote(element)) return newElementWith(element, { backgroundColor: paint })
      const isOnNote = element.type === 'text' && notes.has(element.containerId ?? '')
      return isOnNote ? element : newElementWith(element, { strokeColor: paint })
    }),
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  })
}
