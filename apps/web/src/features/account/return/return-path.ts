// Someone who opens an invite or an app's request while signed out comes back to it after signing in.
import { z } from 'zod'

const carried = z.string().optional().catch(undefined)

export const returnSearch = z.object({ request: carried, invite: carried })

export type ReturnSearch = z.infer<typeof returnSearch>

export function findReturnPath({ request, invite }: ReturnSearch) {
  if (invite) return `/join?${new URLSearchParams({ invite })}`
  return request ? `/connect?request=${request}` : '/'
}

export function readReturnSearch(text: string): ReturnSearch {
  return returnSearch.parse(Object.fromEntries(new URLSearchParams(text)))
}
