import type { LiveEvent } from '@tracker/contract'
import { collectEvents } from '../collect-events.ts'
import { type TellServices, tellPerson } from '../tell-person.ts'
import { describeMoves } from './describe-moves.ts'
import { loadMoves } from './load-moves.ts'

const moveKinds = new Set<LiveEvent['kind']>(['issue-created', 'issue-passed', 'issue-freed'])

export function watchMoves(services: TellServices, waitMilliseconds = 3000) {
  const { database, environment, feed } = services
  return collectEvents({
    feed,
    waitMilliseconds,
    choose: ({ id, kind }) => (moveKinds.has(kind) ? id : null),
    async tellPeople(eventIds: number[]) {
      const people = await loadMoves(database, eventIds)
      await Promise.all(
        people.map(async ([first, ...rest]) => {
          if (!first) return
          const message = describeMoves([first, ...rest], environment.APP_URL)
          await tellPerson(services, { ...first, userId: first.holderId }, message)
        }),
      )
    },
  })
}
