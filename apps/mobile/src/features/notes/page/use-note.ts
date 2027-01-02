// Shows changes at once and saves them behind it. What's typed is sent right away when the page or the app closes.
import { useQueryClient } from '@tanstack/react-query'
import type { OpenDocument } from '@tracker/client'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Alert, AppState } from 'react-native'
import { noteQuery } from '../../../shared/data/queries.ts'
import { useWork } from '../../../shared/data/work.tsx'
import { useRows } from '../../../shared/writing/editor/use-rows.ts'
import { type Row, readRows, writeRows } from '../../../shared/writing/rows/rows.ts'
import { useNoteSavers } from '../note-savers.tsx'

export function useNote(document: OpenDocument) {
  const { api } = useWork()
  const queryClient = useQueryClient()
  const query = noteQuery(api, document.id)
  const savers = useNoteSavers()
  const [saver] = useState(() => savers.open(document.id, document.version))
  const [unsaved] = useState(saver.readUnsaved)
  const [title, setTitle] = useState(unsaved?.title ?? document.title)
  const editor = useRows(
    () => readRows(unsaved?.content ?? document.content),
    (rows) => save({ rows }),
  )
  const now = useRef({ title, rows: editor.rows })
  const state = useSyncExternalStore(saver.subscribe, saver.readState)

  function show(latest: OpenDocument) {
    const next = { title: latest.title, rows: readRows(latest.content) }
    now.current = next
    setTitle(next.title)
    editor.show(next.rows)
    saver.accept(latest.version)
  }

  function save(next: { title?: string; rows?: Row[] }) {
    now.current = { ...now.current, ...next }
    setTitle(now.current.title)
    saver.change({ title: now.current.title, content: writeRows(now.current.rows) })
  }

  useEffect(() => {
    if (state === 'saved' && saver.isBehind(document.version)) show(document)
  })

  useEffect(() => {
    const appState = AppState.addEventListener('change', (next) => {
      if (next !== 'active') void saver.flush()
    })
    return () => {
      appState.remove()
      void saver.flush()
    }
  }, [saver])

  useEffect(() => {
    if (state !== 'conflict') return
    async function settle(keepsMine: boolean) {
      try {
        const latest = await queryClient.fetchQuery({ ...query, staleTime: 0 })
        if (keepsMine) saver.overwrite(latest.version)
        else show(latest)
      } catch {
        ask()
      }
    }
    function ask() {
      Alert.alert(
        'Someone else changed this note',
        'It was saved while you were writing. Only one of the two can stay.',
        [
          { text: 'Keep mine', onPress: () => void settle(true) },
          { text: 'Use theirs', style: 'destructive', onPress: () => void settle(false) },
        ],
      )
    }
    ask()
  }, [state])

  return { editor, title, state, changeTitle: (next: string) => save({ title: next }) }
}
