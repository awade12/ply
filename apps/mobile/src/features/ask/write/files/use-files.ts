import { checkFiles } from '@tracker/client'
import { useRef, useState } from 'react'
import { type FilePlace, filePickers } from './pick-files.ts'
import { type ChosenFile, prepareFile } from './prepare-file.ts'

const explain = (error: unknown) =>
  error instanceof Error ? error.message : 'That file was not added'

export function useFiles() {
  const [files, setFiles] = useState<ChosenFile[]>([])
  const latest = useRef(files)
  const [isAdding, setIsAdding] = useState(false)
  const [problem, setProblem] = useState<string>()

  function keep(next: ChosenFile[]) {
    latest.current = next
    setFiles(next)
  }

  async function add(place: FilePlace) {
    setProblem(undefined)
    setIsAdding(true)
    try {
      for (const picked of await filePickers[place]()) {
        try {
          const chosen = await prepareFile(picked)
          checkFiles(latest.current, chosen)
          keep([...latest.current, chosen])
        } catch (error) {
          setProblem(explain(error))
        }
      }
    } catch (error) {
      setProblem(explain(error))
    }
    setIsAdding(false)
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

  return { files, problem, isAdding, add, remove, clear, putBack }
}

export type Files = ReturnType<typeof useFiles>
