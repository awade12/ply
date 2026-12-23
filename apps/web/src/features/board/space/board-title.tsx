import { useCallback } from 'react'

type BoardTitleProps = {
  title: string
  isLocked: boolean
  isNew: boolean
  onChange: (title: string) => void
  onDone: () => void
}

export function BoardTitle({ title, isLocked, isNew, onChange, onDone }: BoardTitleProps) {
  const focusNew = useCallback(
    (field: HTMLInputElement | null) => {
      if (isNew) field?.focus()
    },
    [isNew],
  )
  return (
    <input
      ref={focusNew}
      aria-label="Title"
      placeholder="Untitled"
      value={title}
      maxLength={200}
      readOnly={isLocked}
      onChange={(event) => onChange(event.target.value)}
      onKeyDown={(event) => {
        if (event.key === 'Enter' && !event.nativeEvent.isComposing) onDone()
      }}
      className="field-sizing-content max-w-full min-w-20 truncate bg-transparent outline-none placeholder:text-ink-muted"
    />
  )
}
