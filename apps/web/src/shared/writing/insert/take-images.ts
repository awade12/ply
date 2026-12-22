// Lets people paste a picture, or drop one where it should go.
import type { EditorProps } from '@tiptap/pm/view'

const findImages = (files: FileList | undefined) =>
  [...(files ?? [])].filter(({ type }) => type.startsWith('image/'))

type TakeImages = (files: File[], position: number) => void

export const takeImages = (onImages: TakeImages): EditorProps => ({
  handlePaste: (view, { clipboardData }) => {
    const images = findImages(clipboardData?.files)
    if (images.length === 0 || clipboardData?.getData('text/plain')) return false
    onImages(images, view.state.selection.from)
    return true
  },
  handleDrop: (view, event) => {
    const images = findImages(event.dataTransfer?.files)
    if (images.length === 0) return false
    event.preventDefault()
    const place = view.posAtCoords({ left: event.clientX, top: event.clientY })
    onImages(images, place?.pos ?? view.state.selection.from)
    return true
  },
})
