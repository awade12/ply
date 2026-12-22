import { Link } from '@tanstack/react-router'
import { Icon } from '../../../shared/ui/icon.tsx'

const topics = [
  { name: 'Keys', place: 'keys' },
  { name: 'Issues', place: 'issues' },
  { name: 'Comments', place: 'comments' },
  { name: 'Projects', place: 'projects' },
  { name: 'Cycles', place: 'cycles' },
]

const example = `curl ${window.location.origin}/api/v1/issues/APP-21/pass \\
  -H "Authorization: Bearer $PLY_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"holderId": "'$PERSON_ID'", "nextStep": "It failed last night"}'`

const topicLook = 'transition-colors hover:text-ink'

export function GuidePicture() {
  return (
    <div className="flex w-full max-w-260 gap-14 rounded-3xl bg-panel p-5 text-[15px] leading-6 font-normal text-ink-soft sm:p-10">
      <nav aria-label="API docs" className="hidden w-45 flex-col gap-2.5 text-ink-muted lg:flex">
        {topics.map(({ name, place }) => (
          <Link
            key={name}
            to="/docs/$page"
            params={{ page: 'api' }}
            hash={place}
            className={`${topicLook} ${name === 'Issues' ? 'font-medium text-ink' : ''}`}
          >
            {name}
          </Link>
        ))}
        <Link to="/docs/$page" params={{ page: 'webhooks' }} className={topicLook}>
          Webhooks
        </Link>
      </nav>
      <div className="min-w-0 flex-1">
        <h3 className="text-2xl leading-8 font-semibold tracking-tight text-ink">
          Pass an issue from a script
        </h3>
        <p className="mt-1.5">Make a key in Settings, then give someone the move with a note.</p>
        <pre className="mt-5 overflow-x-auto rounded-[14px] bg-popup p-5 font-mono text-[13px] leading-6 text-ink sm:p-6 sm:text-sm sm:leading-6">
          {example}
        </pre>
        <p className="mt-5">Ply answers with the issue, and tells that person it’s their move.</p>
        <Link
          to="/docs"
          className="group mt-6 inline-flex items-center gap-2 text-base font-medium text-ink"
        >
          Read the docs
          <Icon name="arrow" className="transition-transform group-hover:translate-x-1" />
        </Link>
      </div>
    </div>
  )
}
