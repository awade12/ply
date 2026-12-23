// Which tool is in use, how it draws, and what the picked things can become.
import type { ActionName } from '@excalidraw/excalidraw/actions/types'
import type { ExcalidrawElement } from '@excalidraw/excalidraw/element/types'
import type { AppState, ExcalidrawImperativeAPI } from '@excalidraw/excalidraw/types'
import { type RefObject, useRef, useState } from 'react'
import { type BoardColor, readColor } from '../canvas/board-colors.ts'
import {
  addNote,
  fillPicked,
  paintPicked,
  pressKey,
  readFillColor,
  routeCorners,
} from '../canvas/draw.ts'
import { isSameLook, type Look, readLook } from '../canvas/read-look.ts'
import { runAction } from '../canvas/run-action.ts'
import type { Fill } from '../look/read-style.ts'
import { isShape, type Tool } from './tools.ts'

export function useTools(
  api: ExcalidrawImperativeAPI | null,
  holder: RefObject<HTMLElement | null>,
) {
  const [look, setLook] = useState<Look>()
  const [noteColor, setNoteColor] = useState<BoardColor>('note-sun')
  const [penColor, setPenColor] = useState<BoardColor>('ink')
  const [fill, setFill] = useState<Fill>('none')
  const widths = useRef({ pen: 1, line: 2 })
  const isForNotes = look?.tool === 'note' || look?.picked === 'note'
  const hasPicked = look !== undefined && look.picked !== 'none'

  function prepareNext({ tool, picked }: Look, now: AppState) {
    const ink = readColor(picked === 'note' ? 'selected' : penColor)
    const wanted: Partial<AppState> = {
      currentItemStrokeColor: ink,
      currentItemStrokeWidth: tool === 'freedraw' ? widths.current.pen : widths.current.line,
      currentItemBackgroundColor: isShape(tool) ? readFillColor(ink, fill) : 'transparent',
      currentItemFillStyle: fill === 'sketch' ? 'hachure' : 'solid',
    }
    const isReady = Object.entries(wanted).every(([key, value]) => Reflect.get(now, key) === value)
    if (!isReady) api?.updateScene({ appState: wanted as AppState })
  }

  function act(name: ActionName, value?: unknown) {
    if (api) {
      runAction(api, holder.current, name, value)
      if (name === 'changeArrowType' && value === 'elbow') routeCorners(api)
    }
  }

  return {
    look,
    color: isForNotes ? noteColor : penColor,
    act,
    follow(elements: readonly ExcalidrawElement[], state: AppState) {
      const next = readLook(elements, state)
      setLook((current) => (current && isSameLook(current, next) ? current : next))
      prepareNext(next, state)
    },
    chooseTool(tool: Tool) {
      if (tool === 'note') api?.setActiveTool({ type: 'custom', customType: 'note' })
      else if (tool === 'image') api?.setActiveTool({ type: 'image', insertOnCanvasDirectly: true })
      else api?.setActiveTool({ type: tool })
      if (tool !== 'image') holder.current?.querySelector<HTMLElement>('.excalidraw')?.focus()
    },
    chooseColor(color: BoardColor) {
      if (isForNotes) setNoteColor(color)
      else setPenColor(color)
      if (!api) return
      if (hasPicked) paintPicked(api, color)
      if (isForNotes) return
      const ink = readColor(color)
      const currentItemBackgroundColor =
        look && isShape(look.tool) ? readFillColor(ink, fill) : 'transparent'
      api.updateScene({ appState: { currentItemStrokeColor: ink, currentItemBackgroundColor } })
    },
    chooseFill(chosen: Fill) {
      setFill(chosen)
      if (!api) return
      if (hasPicked) return fillPicked(api, chosen)
      const currentItemBackgroundColor = readFillColor(readColor(penColor), chosen)
      const currentItemFillStyle = chosen === 'sketch' ? 'hachure' : 'solid'
      api.updateScene({ appState: { currentItemBackgroundColor, currentItemFillStyle } })
    },
    chooseWidth(width: number) {
      widths.current[look?.tool === 'freedraw' ? 'pen' : 'line'] = width
      act('changeStrokeWidth', width)
    },
    placeNote(place: { x: number; y: number }) {
      if (!api) return
      addNote(api, place, noteColor)
      requestAnimationFrame(() => pressKey(holder.current, 'Enter'))
    },
  }
}
