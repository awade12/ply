// Remembers what was written in a note until the server has it, also after the page or the app is closed.
// A note has one saver at a time. Two of them would think of each other as someone else.
import { type QueryClient, useQueryClient } from '@tanstack/react-query'
import {
  type Client,
  createDocumentSaver,
  type Draft,
  type OpenDocument,
  readJson,
} from '@tracker/client'
import { saveDocumentInput } from '@tracker/contract'
import { Directory } from 'expo-file-system'
import { createContext, type ReactNode, use, useEffect, useState } from 'react'
import { AppState } from 'react-native'
import { findWaitingFolder, openFile } from '../../shared/data/offline/saved-file.ts'
import { noteQuery } from '../../shared/data/queries.ts'
import { useWork } from '../../shared/data/work.tsx'

type NoteSaver = ReturnType<typeof createDocumentSaver>

function createNoteSavers(api: Client, client: QueryClient, folder: Directory) {
  const savers = new Map<string, NoteSaver>()
  const openDraft = (id: string) => openFile(folder, id)

  function create(id: string, version: number, unsaved?: Draft) {
    const saver = createDocumentSaver({
      version,
      unsaved,
      send: (json) =>
        readJson(api.documents[':documentId'].$put({ param: { documentId: id }, json })),
      onSaved: (saved) => {
        client.setQueryData(noteQuery(api, id).queryKey, (current) =>
          current && current.version <= saved.version
            ? ({ ...current, ...saved } as OpenDocument)
            : current,
        )
        void client.invalidateQueries({ queryKey: ['documents'] })
      },
    })
    if (unsaved) savers.set(id, saver)
    saver.subscribe(() => {
      const state = saver.readState()
      if (state === 'saved') {
        savers.delete(id)
        openDraft(id).erase()
        return
      }
      savers.set(id, saver)
      if (state !== 'saving') keep(id, saver)
    })
    return saver
  }

  function keep(id: string, saver: NoteSaver) {
    const unsaved = saver.readUnsaved()
    if (unsaved) openDraft(id).write(unsaved)
  }

  return {
    open: (id: string, version: number) => savers.get(id) ?? create(id, version),
    resume() {
      if (!folder.exists) return
      for (const { name } of folder.list()) {
        const id = name.match(/^(.+)\.json$/)?.[1]
        const { data } = saveDocumentInput.safeParse(id && openDraft(id).read())
        if (id && data && !savers.has(id)) void create(id, data.version, data).flush()
      }
    },
    keepAll() {
      for (const [id, saver] of savers) keep(id, saver)
    },
    stop() {
      for (const saver of savers.values()) saver.stop()
    },
  }
}

const SaversContext = createContext<ReturnType<typeof createNoteSavers> | undefined>(undefined)

export function NoteSavers({ children }: { children: ReactNode }) {
  const { api, session, userId } = useWork()
  const client = useQueryClient()
  const [savers] = useState(() => {
    const folder = new Directory(findWaitingFolder(session.address, userId), 'notes')
    return createNoteSavers(api, client, folder)
  })

  useEffect(() => {
    savers.resume()
    const appState = AppState.addEventListener('change', (state) => {
      if (state !== 'active') savers.keepAll()
    })
    return () => {
      appState.remove()
      savers.stop()
    }
  }, [savers])

  return <SaversContext value={savers}>{children}</SaversContext>
}

export function useNoteSavers() {
  const savers = use(SaversContext)
  if (!savers) throw new Error('NoteSavers is missing')
  return savers
}
