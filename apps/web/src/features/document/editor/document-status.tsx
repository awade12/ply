import { Link } from '@tanstack/react-router'
import type { useDocumentSaver } from './saving/use-document-saver.ts'

const stateLabels = { saving: 'Saving…', failed: 'Not saved. Trying again…' }

type DocumentStatusProps = {
  documentId: string
  state: ReturnType<typeof useDocumentSaver>['state']
}

export function DocumentStatus({ documentId, state }: DocumentStatusProps) {
  if (state === 'conflict') return null
  if (state !== 'saved') {
    return (
      <span role="status" className="flex h-8 items-center font-normal text-ink-muted">
        {stateLabels[state]}
      </span>
    )
  }
  return (
    <Link
      to="."
      search={{ doc: documentId, view: 'history' }}
      title="See the history"
      aria-label="Saved. See the history"
      className="flex h-8 items-center rounded-[7px] px-2.5 font-normal text-ink-muted transition-colors hover:bg-selected hover:text-ink"
    >
      Saved
    </Link>
  )
}
