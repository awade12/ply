import type { Editor } from '@tiptap/core'
import { isImageType, maxImageBytes } from '@tracker/contract'
import { useState } from 'react'
import { placeBlock } from './place-block.ts'

const megabyte = 1024 * 1024

async function readSize(file: File) {
  const bitmap = await createImageBitmap(file)
  const { width, height } = bitmap
  bitmap.close()
  return { width, height }
}

function checkFile(file: File) {
  if (!isImageType(file.type)) throw new Error('Use a PNG, JPEG, GIF, WebP or AVIF image')
  if (file.size > maxImageBytes) {
    throw new Error(`Images can be up to ${maxImageBytes / megabyte} MB`)
  }
}

export type UploadImage = (file: File) => Promise<{ id: string }>

export function useImages(upload: UploadImage) {
  const [addingCount, setAddingCount] = useState(0)
  const [problem, setProblem] = useState<string>()

  async function addImage(editor: Editor, file: File, start: number) {
    let position = start
    const follow = ({ transaction }: { transaction: Editor['state']['tr'] }) => {
      position = transaction.mapping.map(position)
    }
    editor.on('transaction', follow)
    setAddingCount((count) => count + 1)
    try {
      checkFile(file)
      const size = await readSize(file).catch(() => {
        throw new Error("This image can't be opened")
      })
      const { id } = await upload(file)
      if (editor.isDestroyed) return
      placeBlock(editor, position, { type: 'imageBlock', attrs: { imageId: id, ...size } })
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'The image was not added')
    } finally {
      editor.off('transaction', follow)
      setAddingCount((count) => count - 1)
    }
  }

  async function addImages(editor: Editor, files: File[], position: number) {
    setProblem(undefined)
    let place = position
    for (const file of files) {
      await addImage(editor, file, place)
      if (editor.isDestroyed) return
      place = editor.state.selection.from
    }
  }

  return { addImages, isAdding: addingCount > 0, problem }
}
