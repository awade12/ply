// Saves while someone writes, and never replaces words that aren't saved yet. Opening an issue changes nothing.
import type { Issue } from '@tracker/client'
import { useEffect, useEffectEvent, useRef } from 'react'
import { AppState } from 'react-native'
import { useChangeIssue } from '../../../shared/data/use-change-issue.ts'
import { readDescription, writeDescription } from '../../../shared/writing/editor/phone-markdown.ts'
import { useRows } from '../../../shared/writing/editor/use-rows.ts'
import type { Row } from '../../../shared/writing/rows/rows.ts'

const pauseMilliseconds = 1500

export function useIssueRows(issue: Issue) {
  const change = useChangeIssue()
  const unsaved = useRef<Row[]>(undefined)
  const sending = useRef<Row[]>(undefined)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const editor = useRows(
    () => readDescription(issue.description),
    (rows) => {
      unsaved.current = rows
      clearTimeout(timer.current)
      timer.current = setTimeout(save, pauseMilliseconds)
    },
  )
  const shown = useRef<string>(undefined)
  shown.current ??= writeDescription(editor.rows)

  function save() {
    clearTimeout(timer.current)
    const rows = unsaved.current
    if (!rows || rows === sending.current) return
    const description = writeDescription(rows)
    if (description === shown.current) {
      unsaved.current = undefined
      return
    }
    sending.current = rows
    change.mutate(
      { issueId: issue.id, change: { description } },
      {
        onSuccess: () => {
          shown.current = description
          if (unsaved.current === rows) unsaved.current = undefined
        },
        onSettled: () => {
          if (sending.current === rows) sending.current = undefined
        },
      },
    )
  }

  const saveNow = useEffectEvent(save)
  const showLatest = useEffectEvent((text: string) => {
    if (unsaved.current) return
    const rows = readDescription(text)
    const latest = writeDescription(rows)
    if (latest === shown.current) return
    shown.current = latest
    editor.show(rows)
  })

  useEffect(() => showLatest(issue.description), [issue.description])

  const isWriting = editor.cursor !== undefined
  useEffect(() => {
    if (!isWriting) saveNow()
  }, [isWriting])

  useEffect(() => {
    const appState = AppState.addEventListener('change', (next) => {
      if (next !== 'active') saveNow()
    })
    return () => {
      appState.remove()
      saveNow()
    }
  }, [])

  return editor
}
