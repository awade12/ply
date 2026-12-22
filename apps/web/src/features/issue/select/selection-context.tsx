// Only issues on screen can stay selected, so nothing hidden by a filter is ever changed.
import { issueStatuses } from '@tracker/contract'
import {
  createContext,
  type ReactNode,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { isFreeKey } from '../../../shared/keyboard/is-free-key.ts'
import type { Issue } from '../data/issue-queries.ts'

type Selection = {
  selected: Issue[]
  isSelected: (issueId: string) => boolean
  toggle: (issueId: string, isRange?: boolean) => void
  clear: () => void
}

const SelectionContext = createContext<Selection>({
  selected: [],
  isSelected: () => false,
  toggle: () => undefined,
  clear: () => undefined,
})

export const useSelection = () => use(SelectionContext)

const findPointedIssue = () =>
  document.querySelector<HTMLElement>('[data-issue]:hover') ??
  document.activeElement?.closest<HTMLElement>('[data-issue]')

export function SelectionProvider({ issues, children }: { issues: Issue[]; children: ReactNode }) {
  const [ids, setIds] = useState<ReadonlySet<string>>(new Set())
  const [lastId, setLastId] = useState<string>()

  const toggle = useCallback(
    (issueId: string, isRange = false) => {
      const order = issueStatuses.flatMap((status) =>
        issues.filter((issue) => issue.status === status).map(({ id }) => id),
      )
      const from = order.indexOf(lastId ?? '')
      const to = order.indexOf(issueId)
      const range =
        isRange && from >= 0 ? order.slice(Math.min(from, to), Math.max(from, to) + 1) : []
      setLastId(issueId)
      setIds((before) => {
        const next = new Set([...before, ...range])
        if (range.length === 0 && !next.delete(issueId)) next.add(issueId)
        return next
      })
    },
    [issues, lastId],
  )
  const clear = useCallback(() => setIds(new Set()), [])

  useEffect(() => {
    function handleKey(event: Event) {
      if (!isFreeKey(event)) return
      if (event.key === 'Escape') clear()
      if (event.key.toLowerCase() !== 'x') return
      const issueId = findPointedIssue()?.dataset.issue
      if (issueId) toggle(issueId, event.shiftKey)
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [toggle, clear])

  const selection = useMemo(
    () => ({
      selected: issues.filter(({ id }) => ids.has(id)),
      isSelected: (issueId: string) => ids.has(issueId),
      toggle,
      clear,
    }),
    [issues, ids, toggle, clear],
  )
  return <SelectionContext value={selection}>{children}</SelectionContext>
}
