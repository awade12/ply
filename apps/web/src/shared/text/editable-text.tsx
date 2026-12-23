// Leaving saves, also with Escape, because a window that closes would otherwise take the text with it.
import { useState } from 'react'

type EditableTextProps = {
  label: string
  value: string
  maxLength: number
  onSave: (text: string) => void
  className: string
  placeholder?: string
  isRequired?: boolean
  isOneLine?: boolean
}

export function EditableText(props: EditableTextProps) {
  const { label, value, maxLength, onSave, className, placeholder, isRequired } = props
  const { isOneLine = isRequired } = props
  const [draft, setDraft] = useState<string>()

  function save() {
    const text = draft?.trim()
    if (text !== undefined && text !== value && (text || !isRequired)) onSave(text)
    setDraft(undefined)
  }

  return (
    <textarea
      aria-label={label}
      placeholder={placeholder}
      value={draft ?? value}
      maxLength={maxLength}
      rows={1}
      onChange={(event) =>
        setDraft(isOneLine ? event.target.value.replace(/\n/g, ' ') : event.target.value)
      }
      onBlur={save}
      onKeyDown={(event) => {
        const isSaving = event.key === 'Enter' && (isOneLine || event.metaKey || event.ctrlKey)
        if (event.nativeEvent.isComposing) return
        if (event.key === 'Escape') event.currentTarget.blur()
        if (!isSaving) return
        event.preventDefault()
        event.currentTarget.blur()
      }}
      className={`field-sizing-content resize-none bg-transparent py-1 caret-ink outline-none transition-colors placeholder:text-ink-muted focus:text-ink ${className}`}
    />
  )
}
