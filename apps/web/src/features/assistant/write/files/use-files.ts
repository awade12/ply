import { maxChatFileBytes, maxChatFiles } from '@tracker/contract'
import { useRef, useState } from 'react'
import { type ChosenFile, prepareFile } from './prepare-file.ts'
import { isVideo } from './see/draw-stills.ts'
import { isPicture } from './see/open-picture.ts'

const maxDataLength = Math.floor((maxChatFileBytes * 4) / 3)
const tooLarge = 'Files can be up to 30 MB together'

const measure = (files: ChosenFile[]) => files.reduce((sum, { data }) => sum + data.length, 0)

export function useFiles() {
  const [files, setFiles] = useState<ChosenFile[]>([])
  const latest = useRef(files)
  const [addingCount, setAddingCount] = useState(0)
  const [problem, setProblem] = useState<string>()

  function keep(next: ChosenFile[]) {
    latest.current = next
    setFiles(next)
  }

  async function addFile(file: File) {
    const isSeen = isPicture(file) || isVideo(file)
    if (!isSeen && file.size > maxChatFileBytes) throw new Error(tooLarge)
    const chosen = await prepareFile(file)
    if (latest.current.length >= maxChatFiles) {
      throw new Error(`You can add up to ${maxChatFiles} files at a time`)
    }
    if (measure(latest.current) + chosen.data.length > maxDataLength) throw new Error(tooLarge)
    keep([...latest.current, chosen])
  }

  async function add(chosen: File[]) {
    setProblem(undefined)
    setAddingCount((count) => count + 1)
    for (const file of chosen) {
      await addFile(file).catch((error) =>
        setProblem(error instanceof Error ? error.message : `${file.name} was not added`),
      )
    }
    setAddingCount((count) => count - 1)
  }

  function remove(id: string) {
    setProblem(undefined)
    keep(latest.current.filter((file) => file.id !== id))
  }

  function clear() {
    setProblem(undefined)
    keep([])
  }

  function putBack(sent: ChosenFile[]) {
    if (latest.current.length === 0) keep(sent)
  }

  return { files, problem, isAdding: addingCount > 0, add, remove, clear, putBack }
}

export type Files = ReturnType<typeof useFiles>
