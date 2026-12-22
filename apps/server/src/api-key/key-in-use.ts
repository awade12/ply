// Set while a request is answered for an API key, so every membership check can keep it inside its own workspace.
import { AsyncLocalStorage } from 'node:async_hooks'

export const keyInUse = new AsyncLocalStorage<{ organizationId: string }>()

export function isOutsideKey(organizationId: string) {
  const key = keyInUse.getStore()
  return key !== undefined && key.organizationId !== organizationId
}
