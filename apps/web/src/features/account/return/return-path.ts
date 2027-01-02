// Someone who opens an invite, an app's request or the phone app's sign-in while signed out comes back to it after signing in.
import { z } from 'zod'

const carried = z.string().optional().catch(undefined)

export const returnSearch = z.object({ request: carried, invite: carried, phone: carried })

export type ReturnSearch = z.infer<typeof returnSearch>

export function findReturnPath({ request, invite, phone }: ReturnSearch) {
  if (phone) return `/phone?${new URLSearchParams({ phone })}`
  if (invite) return `/join?${new URLSearchParams({ invite })}`
  return request ? `/connect?request=${request}` : '/'
}

export function readReturnSearch(text: string): ReturnSearch {
  return returnSearch.parse(Object.fromEntries(new URLSearchParams(text)))
}
