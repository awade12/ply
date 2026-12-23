// Something inside, like the text editor, can take a file for itself first.
import { type DragEvent, useState } from 'react'

const hasFiles = ({ dataTransfer }: DragEvent) => dataTransfer.types.includes('Files')

export function useDrop(isReady: boolean, onAdd: (files: File[]) => void) {
  const [isOver, setIsOver] = useState(false)
  const handlers = {
    onDragOver: (event: DragEvent) => {
      if (!isReady || !hasFiles(event)) return
      event.preventDefault()
      event.dataTransfer.dropEffect = 'copy'
      setIsOver(true)
    },
    onDragLeave: ({ currentTarget, relatedTarget }: DragEvent) => {
      if (relatedTarget instanceof Node && currentTarget.contains(relatedTarget)) return
      setIsOver(false)
    },
    onDrop: (event: DragEvent) => {
      setIsOver(false)
      if (event.isDefaultPrevented()) return
      if (!isReady || !hasFiles(event)) return
      event.preventDefault()
      onAdd([...event.dataTransfer.files])
    },
  }
  return { isOver, handlers }
}
