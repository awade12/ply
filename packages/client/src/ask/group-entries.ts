// A message keeps its key when its saved copy arrives, so it only moves in once.
import type { ChatEntry, ChatStep } from '@tracker/contract'

export type Asked = { text: string; files: string[] }

export type ChatGroup =
  | ({ kind: 'ask'; key: string } & Asked)
  | { kind: 'reply'; key: string; text: string }
  | { kind: 'steps'; key: string; steps: ChatStep[] }

export function groupEntries(entries: ChatEntry[], asked: Asked | undefined, writing: string) {
  const groups: ChatGroup[] = []
  for (const entry of entries) {
    const last = groups.at(-1)
    const key = `${groups.length}`
    if (entry.kind !== 'step') groups.push({ ...entry, key })
    else if (last?.kind === 'steps') last.steps.push(entry)
    else groups.push({ kind: 'steps', key, steps: [entry] })
  }
  if (asked) groups.push({ kind: 'ask', key: `${groups.length}`, ...asked })
  if (writing) groups.push({ kind: 'reply', key: `${groups.length}`, text: writing })
  return groups
}
