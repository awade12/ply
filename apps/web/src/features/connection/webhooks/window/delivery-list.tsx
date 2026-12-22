import { describeExactMoment } from '../../../../shared/date/days.ts'
import type { Delivery } from '../webhook-queries.ts'

function describeDelivery({ deliveredAt, nextAttemptAt, problem }: Delivery) {
  if (deliveredAt) return 'Arrived'
  if (!nextAttemptAt) return `${problem ?? 'No answer'}. Ply stopped trying`
  if (!problem) return 'On its way'
  return `${problem}. Next try ${describeExactMoment(nextAttemptAt)}`
}

export function DeliveryList({ deliveries }: { deliveries: Delivery[] }) {
  if (deliveries.length === 0) {
    return <p className="font-normal text-ink-muted">Nothing has been sent yet.</p>
  }
  return (
    <ul>
      {deliveries.map((delivery) => (
        <li key={delivery.id} className="flex flex-wrap gap-x-4 py-1.5 leading-5 font-normal">
          <code className="w-32 shrink-0 font-mono text-xs leading-5 text-ink-soft">
            {delivery.type}
          </code>
          <span
            className={`min-w-0 flex-1 ${delivery.problem && !delivery.deliveredAt ? 'text-danger' : 'text-ink-soft'}`}
          >
            {describeDelivery(delivery)}
          </span>
          <time dateTime={delivery.createdAt} className="text-ink-muted">
            {describeExactMoment(delivery.createdAt)}
          </time>
        </li>
      ))}
    </ul>
  )
}
