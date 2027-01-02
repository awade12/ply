// A note can ask for a new issue, and so can something shared from another app.
// The page that makes it says which one it became.
import { router } from 'expo-router'
import type { Block } from '../../shared/writing/rows/rows.ts'

export type Asked = { title: string; blocks?: Block[]; onCreated?: (issueId: string) => void }

let waiting: Asked | undefined

export function askForIssue(asked: Asked) {
  waiting = asked
  router.push('/new')
}

export function takeAsked() {
  const asked = waiting
  waiting = undefined
  return asked
}
