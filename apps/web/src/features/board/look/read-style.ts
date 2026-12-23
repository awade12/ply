// What the look window can change: the picked things, or else whatever is drawn next.
import { FONT_FAMILY } from '@excalidraw/excalidraw'
import type { ExcalidrawElement } from '@excalidraw/excalidraw/element/types'
import type { AppState } from '@excalidraw/excalidraw/types'
import { isShape } from '../tools/tools.ts'

export type Fill = 'none' | 'solid' | 'sketch'
export type Part = 'fill' | 'line' | 'arrow' | 'words'

const partsOf: Record<string, Part[]> = {
  rectangle: ['fill', 'line'],
  ellipse: ['fill', 'line'],
  diamond: ['fill', 'line'],
  arrow: ['line', 'arrow'],
  line: ['line'],
  freedraw: ['line'],
  text: ['words'],
}

const readFill = (color: string, style: string): Fill => {
  if (color === 'transparent') return 'none'
  return style === 'solid' ? 'solid' : 'sketch'
}

const readArrow = (one: ExcalidrawElement) => {
  if (one.type !== 'arrow') return undefined
  if ('elbowed' in one && one.elbowed) return 'elbow'
  return one.roundness ? 'round' : 'sharp'
}

export function readStyle(picked: readonly ExcalidrawElement[], state: AppState, isNote: boolean) {
  const kinds = picked.length > 0 ? picked.map(({ type }) => type) : [state.activeTool.type]
  const drawn = picked.find(({ type }) => type !== 'text' && type !== 'frame')
  const shape = picked.find(({ type }) => isShape(type))
  const text = picked.find((one) => one.type === 'text')
  const parts = [...new Set(kinds.flatMap((kind) => partsOf[kind] ?? []))]
  return {
    parts: (isNote ? ['words'] : text ? [...new Set([...parts, 'words'])] : parts) as Part[],
    fill: shape
      ? readFill(shape.backgroundColor, shape.fillStyle)
      : readFill(state.currentItemBackgroundColor, state.currentItemFillStyle),
    line: drawn?.strokeStyle ?? state.currentItemStrokeStyle,
    width: drawn?.strokeWidth ?? state.currentItemStrokeWidth,
    arrow: picked.map(readArrow).find(Boolean) ?? state.currentItemArrowType,
    size: text?.fontSize ?? state.currentItemFontSize,
    font: text?.fontFamily ?? state.currentItemFontFamily ?? FONT_FAMILY.Excalifont,
  }
}

export type Style = ReturnType<typeof readStyle>
