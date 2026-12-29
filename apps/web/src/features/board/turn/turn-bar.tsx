import { shortenName } from '../../person/describe-person.ts'
import type { Person } from '../../team/workspace-queries.ts'
import type { useTurn } from './use-turn.ts'

type TurnBarProps = { turn: ReturnType<typeof useTurn>; people: Person[]; userId: string }

const button =
  'h-10 shrink-0 rounded-[11px] bg-ink/12 px-4 transition-colors enabled:hover:bg-ink/18'

export function TurnBar({ turn: { turn, isMine, isChanging, ask, pass }, ...rest }: TurnBarProps) {
  const { people, userId } = rest
  if (!turn) return null
  const nameOf = (id: string | null) => {
    const person = people.find((each) => each.id === id)
    return person ? shortenName(person) : 'Someone'
  }
  const isAsking = turn.askerId === userId
  const next = turn.askerId && !isAsking ? `${nameOf(turn.askerId)} is next.` : undefined

  return (
    <div
      role="status"
      className="flex h-13 items-center gap-6 rounded-2xl bg-selected pr-1.5 pl-4.5 font-normal text-ink-soft shadow-2xl shadow-black/40"
    >
      {isMine ? (
        <>
          <p className="min-w-0 truncate">
            <span className="font-medium text-ink">{nameOf(turn.askerId)}</span> would like a turn.
          </p>
          <button type="button" disabled={isChanging} onClick={pass} className={button}>
            <span className="font-medium text-ink">Pass it on</span>
          </button>
        </>
      ) : (
        <>
          <p className="min-w-0 truncate">
            <span className="font-medium text-ink">It’s {nameOf(turn.holderId)}’s turn.</span>{' '}
            <span className="@max-xl:hidden">{next ?? 'You can look around.'}</span>
          </p>
          <button
            type="button"
            disabled={isChanging || turn.askerId !== null}
            onClick={ask}
            className={button}
          >
            <span className="font-medium text-ink">
              {isAsking ? 'You’re next' : 'Ask for a turn'}
            </span>
          </button>
        </>
      )}
    </div>
  )
}
