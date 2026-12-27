// Undo, delete and starting to write have no function in Excalidraw, so these press their keys.
import {
  CaptureUpdateAction,
  convertToExcalidrawElements,
  mutateElement,
  newElementWith,
} from '@excalidraw/excalidraw'
import type { ExcalidrawElement } from '@excalidraw/excalidraw/element/types'
import type { ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types'
import type { Fill } from '../look/read-style.ts'
import { isShape } from '../tools/tools.ts'
import { type BoardColor, readColor } from './board-colors.ts'
import { isNote, readIssueId } from './read-look.ts'

const noteSize = 160
const strengths = { solid: '38', sketch: '99' }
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

export const readFillColor = (color: string, fill: Fill) =>
  fill === 'none' ? 'transparent' : `${color.slice(0, 7)}${strengths[fill]}`

export function fillPicked(api: ExcalidrawImperativeAPI, fill: Fill) {
  const { selectedElementIds } = api.getAppState()
  api.updateScene({
    elements: api.getSceneElementsIncludingDeleted().map((element) => {
      const isWanted =
        selectedElementIds[element.id] &&
        isShape(element.type) &&
        !isNote(element) &&
        !readIssueId(element)
      if (!isWanted) return element
      const backgroundColor = readFillColor(element.strokeColor, fill)
      const fillStyle = fill === 'sketch' ? 'hachure' : 'solid'
      return newElementWith(element, { backgroundColor, fillStyle })
    }),
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  })
}

export function routeCorners(api: ExcalidrawImperativeAPI) {
  const { selectedElementIds } = api.getAppState()
  for (const arrow of api.getSceneElements()) {
    if (arrow.type !== 'arrow' || !('elbowed' in arrow) || !arrow.elbowed) continue
    const [first, last] = [arrow.points[0], arrow.points.at(-1)]
    if (selectedElementIds[arrow.id] && first && last)
      mutateElement(arrow, { points: [first, last] })
  }
}

export function paintPicked(api: ExcalidrawImperativeAPI, color: BoardColor) {
  const { selectedElementIds } = api.getAppState()
  const elements = api.getSceneElementsIncludingDeleted()
  const papers = new Set(
    elements.filter((one) => isNote(one) || readIssueId(one)).map(({ id }) => id),
  )
  const paint = readColor(color)
  const isPicked = (element: ExcalidrawElement) =>
    selectedElementIds[element.id] ||
    (element.type === 'text' && element.containerId && selectedElementIds[element.containerId])
  api.updateScene({
    elements: elements.map((element) => {
      if (!isPicked(element) || readIssueId(element)) return element
      if (isNote(element)) return newElementWith(element, { backgroundColor: paint })
      const isOnPaper = element.type === 'text' && papers.has(element.containerId ?? '')
      if (isOnPaper) return element
      const backgroundColor =
        element.backgroundColor === 'transparent'
          ? 'transparent'
          : `${paint.slice(0, 7)}${element.backgroundColor.slice(7)}`
      return newElementWith(element, { strokeColor: paint, backgroundColor })
    }),
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  })
}
