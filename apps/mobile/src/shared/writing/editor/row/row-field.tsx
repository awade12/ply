// The keyboard stays up while the cursor moves from row to row, because the next field takes over before this one lets go.
// Keys pressed in between go to the next row, and the old field starts fresh so it doesn't show them.
// An iPhone says nothing when a tap puts the cursor at the end, so that's where it is until we hear otherwise.
import { useEffect, useRef, useState } from 'react'
import type { TextInputInstance } from 'react-native'
import { Field } from '../../../text/field.tsx'
import { eraseBack, splitRow } from '../../rows/change/change-rows.ts'
import { followTyping } from '../../rows/change/follow-typing.ts'
import { followSign, typeAhead } from '../../rows/change/typed-signs.ts'
import { changeText, isCode, readRuns, readText } from '../../rows/row-text.ts'
import type { Row } from '../../rows/rows.ts'
import type { Editor } from '../use-rows.ts'
import { RowWords } from './row-words.tsx'

const catchUpMilliseconds = 300

type RowFieldProps = { row: Row; editor: Editor; className: string }

export function RowField({ row, editor, className }: RowFieldProps) {
  const field = useRef<TextInputInstance>(null)
  const heard = useRef<{ start: number; end: number }>(undefined)
  const isWriting = useRef(false)
  const hasStrayKeys = useRef(false)
  const [turn, setTurn] = useState(0)
  const { id, block } = row
  const words = readText(block)
  const shown = useRef(words)
  const wanted = editor.focus?.id === id ? editor.focus : undefined

  const readCursor = () => heard.current ?? { start: words.length, end: words.length }

  useEffect(() => {
    if (!wanted) return
    const { place, end = place } = wanted
    heard.current = { start: place, end }
    field.current?.focus()
    field.current?.setSelection(place, end)
    if (isWriting.current) editor.point({ id, start: place, end })
  }, [wanted])

  useEffect(() => {
    const timer = setTimeout(() => {
      if (!hasStrayKeys.current) shown.current = words
    }, catchUpMilliseconds)
    return () => clearTimeout(timer)
  }, [words])

  const findNext = () => (editor.aim.current?.id === id ? undefined : editor.aim.current)

  function type(text: string) {
    const before = shown.current
    shown.current = text
    const next = findNext()
    if (next) {
      hasStrayKeys.current = true
      editor.change((rows) => typeAhead(rows, next, before, text))
      return
    }
    editor.change((rows) => {
      const typed = rows.map((each) => {
        if (each.id !== id) return each
        const next = followTyping(before, readText(each.block), text)
        return { ...each, block: changeText(each.block, next) }
      })
      return followSign(typed, id, before)
    })
  }

  return (
    <Field
      key={turn}
      ref={field}
      label={words || 'Empty line'}
      hint=""
      multiline
      scrollEnabled={false}
      submitBehavior={isCode(row) ? 'newline' : 'submit'}
      onFocus={() => {
        isWriting.current = true
        editor.point({ id, ...readCursor() })
      }}
      onBlur={() => {
        isWriting.current = false
        editor.leave(id)
        if (hasStrayKeys.current) setTurn((current) => current + 1)
        hasStrayKeys.current = false
      }}
      onChangeText={type}
      onSelectionChange={({ nativeEvent: { selection } }) => {
        heard.current = selection
        if (isWriting.current) editor.point({ id, ...selection })
      }}
      onSubmitEditing={() => {
        const next = findNext() ?? { id, place: readCursor().start }
        editor.change((rows) => splitRow(rows, next.id, next.place))
      }}
      onKeyPress={({ nativeEvent: { key } }) => {
        const { start, end } = readCursor()
        if (key === 'Backspace' && !findNext() && start === 0 && end === 0) {
          editor.change((rows) => eraseBack(rows, id))
        }
      }}
      className={`p-0 ${className}`}
    >
      <RowWords runs={readRuns(block)} />
    </Field>
  )
}
