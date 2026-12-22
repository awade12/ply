import { useState } from 'react'

function keepInView(row: HTMLElement | null) {
  const list = row?.parentElement
  if (!row || !list) return
  const bottom = row.offsetTop + row.offsetHeight
  if (row.offsetTop < list.scrollTop) list.scrollTop = row.offsetTop
  else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight
}

export function useHighlight(count: number, onChoose: (index: number) => void) {
  const [index, setIndex] = useState(0)
  const active = Math.min(index, Math.max(0, count - 1))

  function handleKey({ key }: Pick<KeyboardEvent, 'key'>) {
    if (count === 0) return false
    if (key === 'ArrowDown') setIndex((active + 1) % count)
    else if (key === 'ArrowUp') setIndex((active - 1 + count) % count)
    else if (key === 'Enter' || key === 'Tab') onChoose(active)
    else return false
    return true
  }

  return { active, activeRow: keepInView, setIndex, handleKey }
}
