// Keeps what's drawn, what's saved and whose turn it is in step. Excalidraw calls "change" for
// every move of the pointer, so only a new fingerprint of the drawing counts as a change.
import {
  CaptureUpdateAction,
  getSceneVersion,
  hashElementsVersion,
  restoreElements,
} from '@excalidraw/excalidraw'
import type { ImportedDataState } from '@excalidraw/excalidraw/data/types'
import type { ExcalidrawElement } from '@excalidraw/excalidraw/element/types'
import type { ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types'
import { useQueryClient } from '@tanstack/react-query'
import type { BoardContent } from '@tracker/contract'
import { useEffect, useRef, useState } from 'react'
import { documentQuery, type OpenDocument } from '../../document/documents-query.ts'
import type { Draft } from '../../document/editor/saving/document-saver.ts'
import { useDocumentSaver } from '../../document/editor/saving/use-document-saver.ts'
import { loadPictures } from '../pictures/load-pictures.ts'
import { useTurn } from '../turn/use-turn.ts'

const besideTools = { top: 40, right: 24, bottom: 96, left: 24 }

const readFingerprint = (elements: readonly ExcalidrawElement[]) =>
  `${getSceneVersion(elements)}:${hashElementsVersion(elements)}`

export const readElements = (board: OpenDocument) =>
  restoreElements(
    (board.content as Partial<BoardContent>).elements as ImportedDataState['elements'],
    null,
  )

export function useBoard(board: OpenDocument, userId: string) {
  const client = useQueryClient()
  const { saver, state } = useDocumentSaver(board)
  const turn = useTurn(board.id, userId)
  const [api, setApi] = useState<ExcalidrawImperativeAPI | null>(null)
  const [title, setTitle] = useState(board.title)
  const [problem, setProblem] = useState<string>()
  const titleNow = useRef(title)
  const drawn = useRef<string>(undefined)
  const leaving = useRef(() => {})

  const readContent = (elements: readonly ExcalidrawElement[]) =>
    ({
      type: 'board',
      elements: elements.filter(({ isDeleted }) => !isDeleted),
    }) as unknown as Draft['content']

  async function addPictures(elements: readonly ExcalidrawElement[], canvas = api) {
    if (!canvas) return
    const files = await loadPictures(elements, canvas.getFiles())
    if (files.length > 0) canvas.addFiles(files)
  }

  function showEverything(isMoving = true) {
    api?.scrollToContent(undefined, {
      fitToContent: true,
      animate: isMoving,
      canvasOffsets: besideTools,
    })
  }

  function showVersion(latest: OpenDocument) {
    if (!api) return
    const elements = readElements(latest)
    api.updateScene({ elements, captureUpdate: CaptureUpdateAction.NEVER })
    api.history.clear()
    drawn.current = readFingerprint(api.getSceneElementsIncludingDeleted())
    void addPictures(elements)
    titleNow.current = latest.title
    setTitle(latest.title)
    saver.accept(latest.version)
  }

  useEffect(() => {
    if (api && state === 'saved' && saver.isBehind(board.version)) showVersion(board)
  })

  useEffect(() => {
    if (state !== 'conflict') return
    let isCurrent = true
    void client.fetchQuery(documentQuery(board.id)).then((latest) => {
      if (!isCurrent) return
      showVersion(latest)
      setProblem('Someone else drew here first, so your last change wasn’t kept.')
    })
    return () => {
      isCurrent = false
    }
  }, [state])

  useEffect(() => {
    leaving.current = () => {
      if (!turn.isMine) return
      if (saver.readState() !== 'saving') return turn.pass()
      const stop = saver.subscribe(() => {
        if (saver.readState() === 'saving') return
        stop()
        turn.pass()
      })
    }
  })
  useEffect(() => () => leaving.current(), [])

  return {
    api,
    title,
    state,
    turn,
    problem,
    setProblem,
    showEverything,
    open(canvas: ExcalidrawImperativeAPI) {
      setApi(canvas)
      void addPictures(readElements(board), canvas)
    },
    change(elements: readonly ExcalidrawElement[]) {
      const fingerprint = readFingerprint(elements)
      const before = drawn.current
      drawn.current = fingerprint
      if (before === undefined && elements.length > 0) showEverything(false)
      if (before === undefined || before === fingerprint || turn.isWatching) return
      setProblem(undefined)
      saver.change({ title: titleNow.current, content: readContent(elements) })
      turn.start()
    },
    rename(text: string) {
      titleNow.current = text
      setTitle(text)
      saver.change({
        title: text,
        content: readContent(api?.getSceneElements() ?? readElements(board)),
      })
      turn.start()
    },
  }
}
