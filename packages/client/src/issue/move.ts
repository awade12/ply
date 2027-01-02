import type { Issue, Person } from '../api/work.ts'
import { shortenName } from '../words/person.ts'

const words = ['Nothing', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine']

export function describeCount(count: number) {
  const amount = words[count] ?? String(count)
  if (count === 0) return `${amount} needs you`
  return count === 1 ? `${amount} thing needs you` : `${amount} things need you`
}

export function describeRest(count: number) {
  if (count === 0) return "You're not holding anyone up."
  return `Clear ${count === 1 ? 'it' : 'these'} and you're not holding anyone up.`
}

export function chooseAction({ status }: Pick<Issue, 'status'>) {
  if (status === 'todo' || status === 'backlog') return 'Start'
  return status === 'in-review' ? 'Review' : 'Continue'
}

export const describePasser = (passer: Person | undefined, userId: string) =>
  !passer || passer.id === userId
    ? 'You picked this up'
    : `${shortenName(passer)} passed this to you`
