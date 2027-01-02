// Words that are changed right where they are. They're saved when the keyboard goes away or the page closes.
import { useEffect, useEffectEvent, useState } from 'react'
import { Field } from './field.tsx'

type EditableFieldProps = {
  label: string
  hint?: string
  value: string
  maxLength: number
  isRequired?: boolean
  className: string
  onSave: (value: string) => void
  onWriting: (isWriting: boolean) => void
}

export function EditableField(props: EditableFieldProps) {
  const { value, isRequired, className, onSave, onWriting, ...rest } = props
  const [draft, setDraft] = useState<string>()

  function save() {
    const next = draft?.replace(/\s+/g, ' ').trim()
    setDraft(undefined)
    if (next === undefined || next === value || (isRequired && !next)) return
    onSave(next)
  }

  const saveNow = useEffectEvent(save)
  useEffect(() => () => saveNow(), [])

  return (
    <Field
      {...rest}
      multiline
      scrollEnabled={false}
      value={draft ?? value}
      onChangeText={(text) => setDraft(text.replace(/\n/g, ' '))}
      submitBehavior="blurAndSubmit"
      enterKeyHint="done"
      onFocus={() => onWriting(true)}
      onBlur={() => {
        onWriting(false)
        save()
      }}
      className={`p-0 ${className}`}
    />
  )
}
