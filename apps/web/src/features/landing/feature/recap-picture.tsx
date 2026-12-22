import { motion } from 'motion/react'
import { gentle } from '../../../shared/motion/transitions.ts'
import { Avatar } from '../../../shared/ui/avatar.tsx'
import { people } from '../app/sample.ts'

const weeks = [
  { date: 'Oct 12', count: 5 },
  { date: 'Oct 19', count: 7 },
  { date: 'Oct 26', count: 4 },
  { date: 'Nov 2', count: 9 },
  { date: 'Nov 9', count: 6 },
  { date: 'Nov 16', count: 8 },
  { date: 'Nov 23', count: 3 },
  { date: 'Nov 30', count: 10 },
  { date: 'Dec 7', count: 8 },
  { date: 'Dec 14', count: 12 },
]
const mostDone = 12

const holders = [
  { person: people.theo, count: 5 },
  { person: people.imogen, count: 4 },
  { person: people.sana, count: 3 },
  { person: people.noor, count: 1 },
]
const mostHeld = 5

export function RecapPicture() {
  return (
    <div className="flex w-full flex-col gap-9 rounded-t-[20px] bg-panel p-5 font-normal text-ink-muted sm:p-8">
      <p className="font-display text-2xl leading-[30px] font-semibold tracking-tight text-ink">
        12 issues done, 4 more than the week before
      </p>
      <div>
        <p className="mb-2.5 text-sm font-semibold text-ink">Finished each week</p>
        <div className="flex justify-between">
          {weeks.map(({ date, count }, index) => (
            <div key={date} className="flex w-6 flex-col items-center sm:w-7.5">
              <div className="flex h-42 flex-col items-center justify-end gap-1.5">
                <span className={count === mostDone ? 'text-ink' : ''}>{count}</span>
                <motion.span
                  initial={{ height: 0 }}
                  whileInView={{ height: (count / mostDone) * 144 }}
                  viewport={{ once: true }}
                  transition={{ ...gentle, delay: 0.1 + index * 0.03 }}
                  className={`w-4 rounded-t sm:w-6 ${count === mostDone ? 'bg-accent' : 'bg-bar'}`}
                />
              </div>
              <span className="mt-2.5 h-4.5 whitespace-nowrap">
                {(index === 0 || count === mostDone) && date}
              </span>
            </div>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-3 text-sm">
        <p className="font-semibold text-ink">Who has the move now</p>
        {holders.map(({ person, count }) => (
          <p key={person.id} className="flex items-center gap-2.5">
            <Avatar person={person} />
            <span className="w-16 text-ink">{person.name}</span>
            <span className="flex flex-1 items-center gap-2.5">
              <span
                style={{ width: `${(count / mostHeld) * 85}%` }}
                className="h-2 rounded bg-bar"
              />
              {count}
            </span>
          </p>
        ))}
      </div>
    </div>
  )
}
