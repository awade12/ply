import { type SortChoice, sortAgainMonths } from '@tracker/contract'
import type { Holding, Person, UnsortedCount, UnsortedIssue } from '../api/work.ts'
import type { IconName } from '../look/icons.ts'
import { countDays, describeDays } from '../words/holder.ts'
import { listHolders, shortenName } from '../words/person.ts'
import type { SortedIssue } from './sorting.ts'

export type SortAnswer = SortChoice['answer']
export type AnswerChoice = {
  answer: SortAnswer
  icon: IconName
  label: string
  short: string
  note: string
}
export type Gift = { holderId: string; isInCycle: boolean }

const nameReady = (hasCycle: boolean, isBacklog: boolean) => {
  if (hasCycle) return { label: 'Put in this cycle', short: 'Cycle' }
  return isBacklog
    ? { label: 'Ready to start', short: 'Ready' }
    : { label: 'Leave it open', short: 'Open' }
}

export function listChoices(hasCycle: boolean, isBacklog: boolean): AnswerChoice[] {
  return [
    {
      answer: 'give',
      icon: 'arrow',
      label: 'Give to someone',
      short: 'Give',
      note: 'It becomes their move',
    },
    {
      answer: 'ready',
      icon: 'cycle',
      ...nameReady(hasCycle, isBacklog),
      note: 'Anyone can pick it up',
    },
    {
      answer: 'backlog',
      icon: 'archive',
      label: isBacklog ? 'Keep in backlog' : 'Move to backlog',
      short: 'Backlog',
      note: 'Not now, but worth keeping',
    },
    {
      answer: 'close',
      icon: 'close',
      label: 'Close it',
      short: 'Close',
      note: "It doesn't matter anymore",
    },
  ]
}

type Context = { people: Person[]; userId: string; hasCycle: boolean }

function describeChoice(choice: SortChoice, { people, userId, hasCycle }: Context) {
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

export function describeSuggestion({ suggestion }: UnsortedIssue, context: Context) {
  const title = suggestion && describeChoice(suggestion.choice, context)
  if (!title) return
  const { through, actorId, reason, choice } = suggestion
  const source = through ?? context.people.find(({ id }) => id === actorId)?.name ?? 'Someone'
  return { title, choice, text: `${source} suggests this: ${reason}` }
}

export function listReceivers(people: Person[], teamId: string, suggestedId?: string) {
  const receivers = listHolders(people, [teamId])
  return [
    ...receivers.filter(({ id }) => id === suggestedId),
    ...receivers.filter(({ id }) => id !== suggestedId),
  ]
}

export function describeHolding(holding: Holding[] | undefined, personId: string) {
  const found = holding?.find(({ holderId }) => holderId === personId)
  if (!holding) return ''
  if (!found) return 'Holding nothing'
  const days = found.oldest ? countDays(found.oldest) : 0
  const count = `Holding ${found.issueCount}`
  return days > 0 ? `${count}, longest ${describeDays(days)}` : count
}

export const findBusiest = (counts: UnsortedCount[], teamId: string) =>
  counts
    .filter((each) => each.teamId !== teamId)
    .reduce<UnsortedCount | undefined>(
      (most, each) => (most && most.count >= each.count ? most : each),
      undefined,
    )

export function countSorted(sorted: SortedIssue[], userId: string, hasCycle: boolean) {
  const count = (answer: SortAnswer) =>
    sorted.filter(({ choice }) => choice.answer === answer).length
  const yours = sorted.filter(
    ({ choice }) => choice.answer === 'give' && choice.holderId === userId,
  ).length
  return [
    {
      label: 'Given to someone',
      count: count('give'),
      note: yours > 0 ? `${yours} to you` : 'It’s their move now',
    },
    {
      label: hasCycle ? 'In this cycle' : 'Left open',
      count: count('ready'),
      note: 'For anyone to pick up',
    },
    {
      label: 'In the backlog',
      count: count('backlog'),
      note: `Sort asks again in ${sortAgainMonths} months`,
    },
    { label: 'Closed', count: count('close'), note: 'You can still open them again' },
  ].filter((line) => line.count > 0)
}
