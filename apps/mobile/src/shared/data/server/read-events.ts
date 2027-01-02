// Text arrives in pieces, so whatever comes after the last empty line waits for the next piece.
// Now and then the server sends an empty message to keep the line open, which says nothing.
// A server can be newer than the app, so a kind it doesn't know yet is fine.
import { z } from 'zod'

const message = z.object({ kind: z.string() })

export function readEvents(text: string) {
  const messages = text.split('\n\n')
  const rest = messages.pop() ?? ''
  const kinds = messages.flatMap((each) => {
    const data = each.match(/^data: ?(\S.*)$/m)?.[1]
    return data ? [message.parse(JSON.parse(data)).kind] : []
  })
  return { kinds, rest }
}
