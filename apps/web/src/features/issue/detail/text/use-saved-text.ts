// Saves while someone writes, and never replaces words that aren't saved yet.
import { type RefObject, useEffect, useEffectEvent, useRef } from 'react'
import type { MarkdownHandle } from '../../../../shared/writing/markdown/markdown-editor.tsx'
import type { Issue } from '../../data/issue-queries.ts'
import { useChangeIssue } from '../../data/use-change-issue.ts'

const pauseMilliseconds = 2000

export function useSavedText(issue: Issue, editor: RefObject<MarkdownHandle | null>) {
  const change = useChangeIssue()
  const unsaved = useRef<string>(undefined)
  const sending = useRef<string>(undefined)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  function save() {
    clearTimeout(timer.current)
    const description = unsaved.current
    if (description === undefined || description === sending.current) return
    sending.current = description
    change.mutate(
      { issueId: issue.id, change: { description } },
      {
        onSuccess: () => {
          if (unsaved.current === description) unsaved.current = undefined
        },
        onSettled: () => {
          if (sending.current === description) sending.current = undefined
        },
      },
    )
  }

  function write(text: string) {
    unsaved.current = text
    clearTimeout(timer.current)
    timer.current = setTimeout(save, pauseMilliseconds)
  }

  const saveNow = useEffectEvent(save)
  const showLatest = useEffectEvent((text: string) => {
    if (unsaved.current === undefined) editor.current?.show(text)
  })

  useEffect(() => showLatest(issue.description), [issue.description])

  useEffect(() => {
    function warn(event: BeforeUnloadEvent) {
      if (unsaved.current === undefined) return
      saveNow()
      event.preventDefault()
    }
    window.addEventListener('beforeunload', warn)
    return () => {
      window.removeEventListener('beforeunload', warn)
      saveNow()
    }
  }, [])

  return { write, save, error: change.error }
}
