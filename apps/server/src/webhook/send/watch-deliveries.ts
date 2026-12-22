// New messages go out as soon as something changes. The timer picks up the ones that have to be tried again.
import type { Services } from '../../services.ts'
import { deliverDue, type SendServices } from './deliver.ts'

const checkMilliseconds = 10_000

export function watchDeliveries(services: SendServices & Pick<Services, 'feed'>) {
  let working: Promise<void> | null = null
  let isAskedAgain = false
  let isStopped = false

  async function work() {
    do {
      isAskedAgain = false
      const { hasMore } = await deliverDue(services)
      if (hasMore) isAskedAgain = true
    } while (isAskedAgain && !isStopped)
  }

  function start() {
    isAskedAgain = true
    working ??= work()
      .catch(console.error)
      .finally(() => {
        working = null
      })
  }

  const unsubscribe = services.feed.subscribeToAll(start)
  const timer = setInterval(start, checkMilliseconds)
  start()

  return async () => {
    isStopped = true
    unsubscribe()
    clearInterval(timer)
    await working
  }
}
