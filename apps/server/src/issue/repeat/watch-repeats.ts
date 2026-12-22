import type { Database } from '@tracker/database'
import { makeDueIssues } from './make-next-issue.ts'

const checkMilliseconds = 60_000

export function watchRepeats(database: Database) {
  let working: Promise<void> | null = null

  function check() {
    working ??= makeDueIssues(database)
      .catch(console.error)
      .finally(() => {
        working = null
      })
  }

  check()
  const timer = setInterval(check, checkMilliseconds)
  return async () => {
    clearInterval(timer)
    await working
  }
}
