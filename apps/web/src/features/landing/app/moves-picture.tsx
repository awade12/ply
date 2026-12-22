import { Avatar } from '../../../shared/ui/avatar.tsx'
import { AppWindow } from './app-window.tsx'
import { people } from './sample.ts'

const moves = [
  {
    person: people.theo,
    from: 'Theo passed this to you',
    time: '1 day',
    title: 'Riders charged twice after a dropped connection',
    text: 'You know payments best. Can you find where the second charge starts?',
    action: 'Start',
    key: 'APP-21',
    due: 'Due today',
    isDue: true,
  },
  {
    person: people.noor,
    from: 'Noor passed this to you',
    time: 'Today',
    title: 'Show the full cost on the unlock screen',
    text: 'Is the total clear enough when a deposit is included?',
    action: 'Review',
    key: 'APP-26',
    due: 'Due tomorrow',
    isDue: false,
  },
  {
    person: people.sana,
    from: 'You picked this up',
    time: '2 days',
    title: 'Hold a deposit before the ride starts',
    text: 'Take the deposit when the bike unlocks, and give it back when it docks.',
    action: 'Continue',
    key: 'APP-24',
    due: 'Dec 30',
    isDue: false,
  },
]

const waits = [
  {
    person: people.imogen,
    title: 'Refund the deposit when a ride ends early',
    text: 'Imogen has had it for 7 days',
    isStuck: true,
  },
  {
    person: people.theo,
    title: 'Map pin lands one street away from the dock',
    text: 'Theo has had it for 3 days',
    isStuck: false,
  },
]

export function MovesPicture() {
  return (
    <AppWindow page="Your move">
      <div className="flex items-start gap-10 px-5 pt-5 pb-8 text-sm leading-5 font-normal text-ink-soft @4xl:px-8 @4xl:pt-7">
        <div className="flex min-w-0 flex-1 flex-col gap-7.5">
          <div>
            <p className="text-[26px] leading-8 font-semibold tracking-tight text-ink">
              Three things need you
            </p>
            <p className="mt-1 text-[15px] leading-6">
              Clear these and you’re not holding anyone up.
            </p>
          </div>
          {moves.map((move) => (
            <div key={move.key} className="flex gap-4">
              <Avatar person={move.person} size="large" />
              <div className="min-w-0 flex-1">
                <p className="flex justify-between gap-4">
                  {move.from}
                  <span className="shrink-0">{move.time}</span>
                </p>
                <p className="mt-1 text-base leading-6 font-semibold text-ink">{move.title}</p>
                <p className="mt-1 leading-5.5">{move.text}</p>
                <p className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="rounded-[7px] bg-accent px-3 py-1.5 font-semibold text-accent-ink">
                    {move.action}
                  </span>
                  <span className="rounded-[7px] bg-chip px-3 py-1.5 text-ink">Pass</span>
                  <span className="ml-2 text-ink-muted">{move.key}</span>
                  <span className={`ml-2 ${move.isDue ? 'text-stuck' : 'text-ink-muted'}`}>
                    {move.due}
                  </span>
                </p>
              </div>
            </div>
          ))}
        </div>
        <div className="hidden w-66 shrink-0 flex-col gap-4.5 rounded-[10px] bg-raised p-5 @5xl:flex">
          <p className="text-ink-muted">You’re waiting on</p>
          {waits.map(({ person, title, text, isStuck }) => (
            <div key={title} className="flex gap-3">
              <Avatar person={person} />
              <p className="text-ink">
                {title}
                <span
                  className={`mt-0.5 block text-ui ${isStuck ? 'text-stuck' : 'text-ink-muted'}`}
                >
                  {text}
                </span>
              </p>
            </div>
          ))}
        </div>
      </div>
    </AppWindow>
  )
}
