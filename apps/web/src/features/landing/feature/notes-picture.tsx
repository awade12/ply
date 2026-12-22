import { StatusMark } from '../../issue/marks/status-mark.tsx'

const notes = ['Monday planning', 'Questions for the bank', 'What riders told us', 'Launch day']

const linkedIssues = [
  {
    key: 'APP-24',
    title: 'Hold a deposit before the ride starts',
    status: 'in-progress',
    move: 'Your move',
    color: 'text-accent',
  },
  {
    key: 'APP-20',
    title: 'Refund the deposit when a ride ends early',
    status: 'in-review',
    move: 'Imogen, 7 days',
    color: 'text-stuck',
  },
] as const

const steps = [
  { text: 'Agree on the amount', isDone: true },
  { text: 'Test it with a card that gets refused', isDone: true },
  { text: 'Write the message riders see', isDone: false },
]

const inserts = [
  { name: 'Heading', hint: '#' },
  { name: 'List', hint: '-' },
  { name: 'Checklist', hint: '[ ]' },
  { name: 'Image', hint: 'or paste one' },
  { name: 'Link', hint: '⌘K' },
  { name: 'New issue', hint: 'starts here' },
  { name: 'Existing issue', hint: 'find by name' },
]

function Step({ text, isDone }: (typeof steps)[number]) {
  return (
    <p className={`flex items-center gap-2.5 ${isDone ? 'text-ink-muted' : ''}`}>
      <svg viewBox="0 0 18 18" aria-hidden="true" className="size-4.5">
        <rect
          x="1.75"
          y="1.75"
          width="14.5"
          height="14.5"
          rx="4"
          strokeWidth="1.5"
          className={isDone ? 'fill-accent stroke-accent' : 'fill-none stroke-ink-muted'}
        />
        {isDone && (
          <path
            d="M5.3 9.3L7.8 11.8L12.7 6.6"
            fill="none"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="stroke-accent-ink"
          />
        )}
      </svg>
      {text}
    </p>
  )
}

export function NotesPicture() {
  return (
    <div className="@container w-full">
      <div className="flex rounded-t-[20px] bg-panel text-[15px] leading-6 font-normal">
        <div className="hidden w-70 flex-col gap-1 px-4 py-9 text-sm text-ink-soft @4xl:flex">
          <p className="mb-4 flex items-center gap-2.5 px-3 text-[15px] font-semibold text-ink">
            <span className="size-2.5 rounded-[3px] bg-tag-teal" />
            Pay and ride
          </p>
          <p className="rounded-[9px] bg-selected px-3 py-2 font-medium text-ink">
            How deposits work
          </p>
          {notes.map((note) => (
            <p key={note} className="px-3 py-2">
              {note}
            </p>
          ))}
        </div>
        <div className="flex w-full flex-col gap-4 px-5 pt-7 pb-10 @4xl:w-200 @4xl:pt-12 @4xl:pr-5 @4xl:pl-25">
          <p className="text-title font-semibold">How deposits work</p>
          <p className="max-w-150">
            We hold $20 when a bike unlocks and give it back when it docks. If a ride goes over $20,
            we charge the difference.
          </p>
          {linkedIssues.map(({ key, title, status, move, color }) => (
            <p key={key} className="flex h-11 items-center gap-2.5 rounded-[9px] bg-popup px-3.5">
              <StatusMark status={status} />
              <span className="text-ui text-ink-muted max-sm:hidden">{key}</span>
              <span className="min-w-0 flex-1 truncate text-ui font-medium">{title}</span>
              <span className={`shrink-0 text-xs font-medium ${color}`}>{move}</span>
            </p>
          ))}
          <p className="mt-2 text-lg font-semibold">Before we ship</p>
          <div className="flex flex-col gap-2.5">
            {steps.map((step) => (
              <Step key={step.text} {...step} />
            ))}
          </div>
          <p className="mt-1">/</p>
          <div className="-mt-2 w-full max-w-75 rounded-[14px] bg-selected p-1.5 text-sm">
            {inserts.map(({ name, hint }, index) => (
              <p
                key={name}
                className={`flex h-8.5 items-center justify-between rounded-[9px] px-3 ${index === 0 ? 'bg-line-strong' : ''}`}
              >
                {name}
                <span className="text-ui text-ink-muted">{hint}</span>
              </p>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
