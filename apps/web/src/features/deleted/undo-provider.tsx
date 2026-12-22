// Lives above every page, because the page of the deleted thing is gone by the time you want to undo.
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createContext, type ReactNode, use, useCallback, useState } from 'react'
import { UndoMessage } from '../../shared/window/undo-message.tsx'
import { reloadAfterDeleting } from './deleted-queries.ts'

type Deletion = {
  id: string
  text: string
  restore: () => Promise<unknown>
  open: () => Promise<void>
}

const UndoContext = createContext<(deletion: Deletion) => void>(() => undefined)

export const useOfferUndo = () => use(UndoContext)

export function UndoProvider({ children }: { children: ReactNode }) {
  const client = useQueryClient()
  const [deletion, setDeletion] = useState<Deletion>()
  const close = useCallback(() => setDeletion(undefined), [])
  const undo = useMutation({
    mutationFn: ({ restore }: Deletion) => restore(),
    onSuccess: async (_restored, { open }) => {
      await reloadAfterDeleting(client)
      await open()
      close()
    },
  })

  function offer(next: Deletion) {
    undo.reset()
    setDeletion(next)
  }

  return (
    <UndoContext value={offer}>
      {children}
      <UndoMessage
        deletedId={deletion?.id}
        text={undo.error?.message ?? deletion?.text ?? ''}
        isBusy={undo.isPending}
        onUndo={() => deletion && undo.mutate(deletion)}
        onClose={close}
      />
    </UndoContext>
  )
}
