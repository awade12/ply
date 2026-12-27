// An issue on a board is a shape that knows its issue. It keeps the place, size and words of the
// sticky note it came from, so arrows, search and saved pictures still work.
import { CaptureUpdateAction, newElementWith } from '@excalidraw/excalidraw'
import type { ExcalidrawElement } from '@excalidraw/excalidraw/element/types'
import type { ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types'
import { readColor } from '../canvas/board-colors.ts'
import { isNote, readIssueId } from '../canvas/read-look.ts'

const longestTitle = 200
const rowHeight = 80
export const cardRadius = 14

const isLabelOf = (element: ExcalidrawElement, ids: { has: (id: string) => boolean }) =>
  element.type === 'text' && ids.has(element.containerId ?? '')

export function readWords(elements: readonly ExcalidrawElement[], id: string) {
  const label = elements.find((one) => !one.isDeleted && isLabelOf(one, new Set([id])))
  return label?.type === 'text' ? label.originalText.trim() : ''
}

function splitWords(words: string) {
  const [first = '', ...rest] = words.split('\n')
  if (first.length > longestTitle) {
    return { title: `${first.slice(0, longestTitle - 1).trimEnd()}…`, description: words }
  }
  const description = rest.filter((line) => line.trim()).join('\n\n')
  return { title: first.trim(), description }
}

export function listPickedNotes(api: ExcalidrawImperativeAPI) {
  const { selectedElementIds } = api.getAppState()
  const elements = api.getSceneElements()
  const findRow = ({ y }: ExcalidrawElement) => Math.round(y / rowHeight)
  return elements
    .filter((one) => selectedElementIds[one.id] && isNote(one))
    .toSorted((one, other) => findRow(one) - findRow(other) || one.x - other.x)
    .map(({ id }) => ({ id, ...splitWords(readWords(elements, id)) }))
    .filter(({ title }) => title !== '')
}

export function turnIntoCards(api: ExcalidrawImperativeAPI, issueIds: Map<string, string>) {
  const elements = api.getSceneElementsIncludingDeleted()
  const before = elements.filter((one) => issueIds.has(one.id) || isLabelOf(one, issueIds))
  api.updateScene({
    elements: elements.map((element) => {
      if (isLabelOf(element, issueIds)) {
        return newElementWith(element, { strokeColor: readColor('ink') })
      }
      const issueId = issueIds.get(element.id)
      if (!issueId) return element
      return newElementWith(element, {
        customData: { issueId },
        backgroundColor: readColor('selected'),
        roundness: { type: 3, value: cardRadius },
      })
    }),
    appState: { selectedElementIds: {}, selectedGroupIds: {} },
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  })
  return before
}

export function turnIntoNotes(api: ExcalidrawImperativeAPI, notes: ExcalidrawElement[]) {
  const looks = new Map(notes.map((note) => [note.id, note]))
  api.updateScene({
    elements: api.getSceneElementsIncludingDeleted().map((element) => {
      const look = looks.get(element.id)
      if (!look) return element
      const { customData, backgroundColor, strokeColor, roundness } = look
      return newElementWith(element, { customData, backgroundColor, strokeColor, roundness })
    }),
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  })
}

export function listCards(elements: readonly ExcalidrawElement[]) {
  return elements.flatMap((element) => {
    const issueId = readIssueId(element)
    if (!issueId || element.isDeleted) return []
    const { id, x, y, width, height, angle } = element
    return [{ id, issueId, title: readWords(elements, id), x, y, width, height, angle }]
  })
}

export type Card = ReturnType<typeof listCards>[number]
