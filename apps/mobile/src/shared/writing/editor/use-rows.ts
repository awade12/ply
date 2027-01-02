// The lines someone writes in, for a note or an issue. The cursor is only known while a line is being written in.
import { useRef, useState } from 'react'
import type { Change } from '../rows/change/change-rows.ts'
import type { Row } from '../rows/rows.ts'

export type Cursor = { id: number; start: number; end: number }

export function useRows(read: () => Row[], onChange: (rows: Row[]) => void) {
  const [rows, setRows] = useState(read)
  const [focus, setFocus] = useState<Change['focus']>()
  const [cursor, setCursor] = useState<Cursor>()
  const now = useRef(rows)
  const aim = useRef<Change['focus']>(undefined)

  function show(next: Row[]) {
    now.current = next
    setRows(next)
  }

  return {
    rows,
    focus,
    cursor,
    aim,
    show,
    point: setCursor,
    leave(id: number) {
      setCursor((current) => (current?.id === id ? undefined : current))
      setFocus((current) => (current?.id === id ? undefined : current))
      if (aim.current?.id === id) aim.current = undefined
    },
    change(update: (rows: Row[]) => Change) {
      const next = update(now.current)
      if (next.rows !== now.current) {
        show(next.rows)
        onChange(next.rows)
      }
      if (!next.focus) return
      aim.current = next.focus
      setFocus(next.focus)
    },
  }
}

export type Editor = ReturnType<typeof useRows>
