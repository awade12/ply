// An older version of a board, as one still picture.
import '../canvas/board-files.ts'
import { exportToSvg, restoreElements } from '@excalidraw/excalidraw'
import type { ImportedDataState } from '@excalidraw/excalidraw/data/types'
import { useEffect, useRef, useState } from 'react'
import { loadPictures } from './load-pictures.ts'

type BoardPictureProps = { content: { elements?: unknown } }

export default function BoardPicture({ content }: BoardPictureProps) {
  const holder = useRef<HTMLDivElement>(null)
  const [isEmpty, setIsEmpty] = useState(false)

  useEffect(() => {
    let isCurrent = true
    async function draw() {
      const elements = restoreElements(content.elements as ImportedDataState['elements'], null)
      const loaded = await loadPictures(elements, {})
      const files = Object.fromEntries(loaded.map((file) => [file.id, file]))
      const appState = { exportBackground: false }
      const picture = await exportToSvg({ elements, files, appState, exportPadding: 0 })
      if (!isCurrent) return
      picture.setAttribute('class', 'h-auto w-full')
      picture.setAttribute('role', 'img')
      picture.setAttribute('aria-label', 'The board at that time')
      setIsEmpty(elements.length === 0)
      holder.current?.replaceChildren(...(elements.length > 0 ? [picture] : []))
    }
    void draw()
    return () => {
      isCurrent = false
    }
  }, [content])

  return (
    <div className="pb-24">
      {isEmpty && <p className="font-normal text-ink-soft">The board was empty.</p>}
      <div ref={holder} />
    </div>
  )
}
