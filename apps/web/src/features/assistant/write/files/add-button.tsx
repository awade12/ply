import { useRef } from 'react'
import { Icon } from '../../../../shared/ui/icon.tsx'

export function AddButton({ onAdd }: { onAdd: (files: File[]) => void }) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <>
      <input
        ref={input}
        type="file"
        multiple
        hidden
        aria-label="Files"
        onChange={({ currentTarget }) => {
          onAdd([...(currentTarget.files ?? [])])
          currentTarget.value = ''
        }}
      />
      <button
        type="button"
        aria-label="Add files"
        title="Add files"
        onClick={() => input.current?.click()}
        className="-ml-1.5 grid size-7 shrink-0 place-items-center rounded-md text-ink-muted transition-colors hover:text-ink"
      >
        <Icon name="attach" />
      </button>
    </>
  )
}
