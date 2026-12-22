import { Avatar } from '../../../shared/ui/avatar.tsx'
import { people } from '../app/sample.ts'

const turns = [
  {
    person: people.sana,
    from: 'You passed this to Claude',
    text: 'The app tries again when the signal drops. Can you make sure a ride is only charged once?',
  },
  {
    person: people.claude,
    from: 'Claude passed this back to you',
    text: 'Each ride now has its own payment number, so a second try can’t charge again. I added a test that drops the signal halfway. Is the message riders see okay?',
  },
]

export function AgentPicture() {
  return (
    <div className="flex w-full max-w-190 flex-col gap-7 rounded-3xl bg-panel p-5 text-[15px] leading-6 font-normal sm:p-10">
      <div>
        <p className="text-ink-muted">APP-21</p>
        <p className="mt-1.5 text-xl leading-7 font-semibold tracking-tight sm:text-2xl sm:leading-8">
          Riders charged twice after a dropped connection
        </p>
      </div>
      {turns.map(({ person, from, text }) => (
        <div key={from} className="flex gap-4">
          <Avatar person={person} size="large" />
          <div className="pt-1">
            <p className="text-ink-muted">{from}</p>
            <p className="mt-1">{text}</p>
          </div>
        </div>
      ))}
      <div className="flex h-16 items-center justify-between rounded-[14px] bg-accent pr-3 pl-5 text-lg font-semibold text-accent-ink sm:pl-6">
        It’s your move
        <span className="rounded-[9px] bg-accent-ink px-4.5 py-2 text-[15px] leading-6 text-ink">
          Review
        </span>
      </div>
    </div>
  )
}
