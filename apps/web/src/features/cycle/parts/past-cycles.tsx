import { type Cycle, describeDates } from '../cycles-query.ts'

export function PastCycles({ cycles }: { cycles: Cycle[] }) {
  return (
    <section className="mt-6 border-t border-line px-5 py-6">
      <h2 className="mb-2 text-ink-muted">Past cycles</h2>
      <ul>
        {cycles.map((cycle) => (
          <li
            key={cycle.id}
            className="flex items-center gap-4 border-b border-line py-3 last:border-0"
          >
            <span className="w-20">Cycle {cycle.number}</span>
            <span className="flex-1 font-normal text-ink-soft">{describeDates(cycle)}</span>
            <span className="font-normal text-ink-soft tabular-nums">
              {cycle.doneCount} of {cycle.issueCount} done
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
