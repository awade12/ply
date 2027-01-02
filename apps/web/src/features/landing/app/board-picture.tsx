import { statusLabels } from '@tracker/client'
import { motion } from 'motion/react'
import { Avatar } from '../../../shared/ui/avatar.tsx'
import { Icon } from '../../../shared/ui/icon.tsx'
import { PriorityMark } from '../../issue/marks/priority-mark.tsx'
import { StatusMark } from '../../issue/marks/status-mark.tsx'
import { AppWindow } from './app-window.tsx'
import { draggedIssue, issues, moodColors, people, type SampleIssue } from './sample.ts'

const finished = [
  { key: 'APP-18', date: 'Dec 21', person: people.sana, title: 'Pay with a saved card' },
  { key: 'APP-17', date: 'Dec 21', person: people.noor, title: 'Send a receipt after every ride' },
  { key: 'APP-16', date: 'Dec 18', person: people.theo, title: 'Show free docks on the map' },
  { key: 'APP-15', date: 'Dec 17', person: people.claude, title: 'Unlock a bike without a signal' },
  { key: 'APP-14', date: 'Dec 17', person: people.imogen, title: 'Explain why a card was refused' },
  { key: 'APP-13', date: 'Dec 16', person: people.noor, title: 'Let riders pause a ride' },
]

function Card({ issue, isLifted = false }: { issue: SampleIssue; isLifted?: boolean }) {
  return (
    <div
      className={`rounded-[9px] border p-3 text-xs leading-5 ${isLifted ? 'border-line-strong bg-chip shadow-2xl shadow-black/60' : 'border-line bg-popup'}`}
    >
      <p className="flex items-center gap-2 text-ink-soft">
        <span className="mr-auto font-normal text-ink-muted">{issue.key}</span>
        <span className={issue.mood && moodColors[issue.mood]}>{issue.move}</span>
        <Avatar person={issue.holder} />
      </p>
      <p className="mt-1 text-ui text-ink">{issue.title}</p>
      <p className="mt-2 flex items-center gap-2.5 leading-4 text-ink-soft">
        <PriorityMark priority={issue.priority} />
        {issue.labels.map(({ name, color }) => (
          <span key={name} className="flex items-center gap-1.5">
            <span className={`size-2 rounded-full ${color}`} />
            {name}
          </span>
        ))}
        <span className={`ml-auto ${issue.isLate ? 'text-urgent' : ''}`}>{issue.due}</span>
      </p>
    </div>
  )
}

function DraggedCard() {
  return (
    <div className="relative h-27 rounded-[9px] bg-raised">
      <motion.div
        initial={{ x: -276, y: 0 }}
        whileInView={{ x: -44, y: 6 }}
        viewport={{ once: true, amount: 1 }}
        transition={{ type: 'spring', bounce: 0.1, visualDuration: 0.9, delay: 0.4 }}
        className="absolute inset-x-0 top-0 z-10 hidden @4xl:block"
      >
        <Card issue={draggedIssue} isLifted />
        <svg viewBox="0 0 26 28" aria-hidden="true" className="absolute top-21 left-49 h-7">
          <path
            d="M4 3L21 14L13 15.5L9.5 23Z"
            className="fill-ink stroke-canvas"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </svg>
      </motion.div>
    </div>
  )
}

const columns = [
  { status: 'todo', count: 4 },
  { status: 'in-progress', count: 4 },
  { status: 'in-review', count: 3 },
  { status: 'done', count: 14 },
] as const

export function BoardPicture() {
  return (
    <AppWindow page="Issues" otherView="list" hasSidebar={false}>
      <div className="flex min-h-0 flex-1 px-1 pb-2">
        {columns.map(({ status, count }) => {
          const cards = issues.filter(
            (issue) => issue.status === status && issue.key !== draggedIssue.key,
          )
          const [first, ...rest] = cards
          return (
            <div
              key={status}
              className={`w-72 shrink-0 rounded-[10px] px-2 pb-2 @4xl:w-auto @4xl:flex-1 @4xl:shrink ${status === 'in-review' ? 'bg-selected' : ''}`}
            >
              <p className="flex h-12 items-center gap-2.5 px-3">
                <StatusMark status={status} />
                {statusLabels[status]}
                <span className="font-normal text-ink-muted">{count}</span>
                <Icon name="plus" className="ml-auto text-ink-muted" />
              </p>
              <div className="flex flex-col gap-2">
                {first && <Card issue={first} />}
                {status === 'in-review' && <DraggedCard />}
                {rest.map((issue) => (
                  <Card key={issue.key} issue={issue} />
                ))}
                {status === 'done' &&
                  finished.map(({ key, date, person, title }) => (
                    <div key={key} className="p-3 text-ink-soft">
                      <p className="mb-1 flex items-center gap-2 text-xs font-normal text-ink-muted">
                        <span className="mr-auto">{key}</span>
                        {date}
                        <Avatar person={person} />
                      </p>
                      {title}
                    </div>
                  ))}
              </div>
            </div>
          )
        })}
      </div>
    </AppWindow>
  )
}
