// Some changes can wait on the phone until the server answers. They're sent one by one, in the order they were made.
// An answer in passingStatuses says the server is being updated, is busy or wants a new sign-in, and nothing about the change itself.
import type { MutationFilters, QueryClient } from '@tanstack/react-query'
import { ApiError } from '@tracker/client'

const scope = { id: 'send-later' }
const maxPause = 15_000
const passingStatuses = [401, 408, 429, 502, 503, 504]

export const canTryAgain = (error: Error) =>
  !(error instanceof ApiError) || passingStatuses.includes(error.status)

export const isWaiting: MutationFilters = {
  status: 'pending',
  predicate: ({ options }) => options.scope?.id === scope.id,
}

export const listWaiting = (client: QueryClient) => client.getMutationCache().findAll(isWaiting)

export const sendLater = (client: QueryClient) => ({
  scope,
  networkMode: 'online' as const,
  retry: (_failures: number, error: Error) =>
    canTryAgain(error) && client.getMutationCache().getAll().length > 0,
  retryDelay: (failures: number) => Math.min(1_000 * 2 ** failures, maxPause),
})

export const describeWaiting = (count: number) => `${count} ${count === 1 ? 'change' : 'changes'}`
