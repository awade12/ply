import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { documentQuery, type ProjectDocument, saveDocument } from '../../documents-query.ts'
import { createDocumentSaver } from './document-saver.ts'

export function useDocumentSaver(document: ProjectDocument) {
  const client = useQueryClient()
  const { id } = document
  const [saver] = useState(() =>
    createDocumentSaver({
      version: document.version,
      send: (input) => saveDocument(id, input),
      onSaved: (saved) => {
        client.setQueryData(documentQuery(id).queryKey, (current) =>
          current && current.version <= saved.version
            ? ({ ...current, ...saved } as ProjectDocument)
            : current,
        )
        void client.invalidateQueries({ queryKey: ['documents'] })
      },
    }),
  )
  const state = useSyncExternalStore(saver.subscribe, saver.readState)

  useEffect(() => {
    function warn(event: BeforeUnloadEvent) {
      if (saver.readState() === 'saved') return
      void saver.flush()
      event.preventDefault()
    }
    window.addEventListener('beforeunload', warn)
    return () => {
      window.removeEventListener('beforeunload', warn)
      void saver.flush()
    }
  }, [saver])

  return { saver, state }
}
