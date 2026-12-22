import type { SortChoice } from '@tracker/contract'
import { shortenName } from '../../person/describe-person.ts'
import type { Person } from '../../team/workspace-queries.ts'

type Context = { people: Person[]; userId: string; hasCycle: boolean }

export function describeChoice(choice: SortChoice, { people, userId, hasCycle }: Context) {
  switch (choice.answer) {
    case 'give': {
      const holder = people.find(({ id, isConnected }) => id === choice.holderId && isConnected)
      if (!holder) return
      const receiver =
        holder.id === userId ? 'Take it yourself' : `Give it to ${shortenName(holder)}`
      return choice.isInCycle && hasCycle ? `${receiver}, in this cycle` : receiver
    }
    case 'ready':
      return hasCycle ? 'Put it in this cycle' : 'Leave it for anyone to pick up'
    case 'backlog':
      return 'Keep it in the backlog'
    case 'close':
      return 'Close it'
  }
}
