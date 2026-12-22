import { findPlace } from '../tell-person.ts'
import type { Move } from './load-moves.ts'

const maxTitles = 3

function describeOne({ isFreed, isRepeat, actorName }: Move, name: string) {
  if (isRepeat) return `${name} is back, and it’s your move`
  return isFreed ? `${name} can start now` : `${actorName} passed you ${name}`
}

export function describeMoves(moves: [Move, ...Move[]], appUrl: string) {
  const [first] = moves
  const place = findPlace(appUrl, first.slug)
  const names = new Set(moves.map(({ actorName }) => actorName))
  const name = `${first.code}-${first.number}`

  if (moves.length === 1) {
    return {
      title: describeOne(first, name),
      body: first.nextStep ? `${first.title}\n${first.nextStep}` : first.title,
      url: `${place}/${first.code}/${first.number}`,
      tag: first.issueId,
    }
  }
  const isOnePasser =
    names.size === 1 && moves.every(({ isFreed, isRepeat }) => !isFreed && !isRepeat)
  const rest = moves.length - maxTitles
  const titles = moves.slice(0, maxTitles).map(({ title }) => title)
  return {
    title: isOnePasser
      ? `${first.actorName} passed you ${moves.length} issues`
      : `${moves.length} issues are now your move`,
    body: [...titles, ...(rest > 0 ? [`and ${rest} more`] : [])].join('\n'),
    url: `${place}/your-move`,
    tag: moves.map(({ issueId }) => issueId).join(),
  }
}
