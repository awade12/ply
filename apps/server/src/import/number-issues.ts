// An issue keeps its Linear number when the team has the same code, so CHR-12 stays CHR-12.
// Any other issue gets the next free number.
import { shortenTeamCode, splitIssueKey } from '@tracker/contract'
import { and, eq, inArray, issue, type Transaction, type team } from '@tracker/database'

const highestNumber = 1_000_000

export async function numberIssues(
  transaction: Transaction,
  home: typeof team.$inferSelect,
  keys: string[],
) {
  const wanted = new Map<string, number>()
  for (const key of keys) {
    const { teamCode, number } = splitIssueKey(key)
    const isOwn = shortenTeamCode(teamCode) === home.code
    if (isOwn && number > 0 && number < highestNumber) wanted.set(key, number)
  }
  const taken = await transaction
    .select({ number: issue.number })
    .from(issue)
    .where(and(eq(issue.teamId, home.id), inArray(issue.number, [...wanted.values()])))
  const used = new Set(taken.map(({ number }) => number))

  const numbers = new Map<string, number>()
  for (const [key, number] of wanted) {
    if (used.has(number)) continue
    used.add(number)
    numbers.set(key, number)
  }
  let last = Math.max(home.issueCount, ...numbers.values())
  for (const key of keys) {
    if (numbers.has(key)) continue
    last += 1
    numbers.set(key, last)
  }
  return { numbers, last }
}
