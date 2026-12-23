// The address is always given, or the SDK would take one from a setting that is meant for other programs.
// Errors from the provider are turned into plain words here, so its own messages and headers stay out of the log.
import Anthropic from '@anthropic-ai/sdk'
import { HTTPException } from 'hono/http-exception'

export type ClaudeAccess = { apiKey: string; baseURL: string }

export const openClaude = (access: ClaudeAccess) => new Anthropic({ ...access, authToken: null })

export function explainProblem(error: unknown) {
  if (error instanceof Anthropic.AuthenticationError)
    return 'Anthropic doesn’t accept this key. Check it in Settings, under Ply agent.'
  if (error instanceof Anthropic.PermissionDeniedError || error instanceof Anthropic.NotFoundError)
    return 'This key can’t use that model. Pick another one next to the send button, or check the key in the Claude Console.'
  if (error instanceof Anthropic.RateLimitError)
    return 'Anthropic is getting too many requests from this key. Wait a minute and try again.'
  if (error instanceof Anthropic.APIConnectionError)
    return 'Ply couldn’t reach Anthropic. Check the connection of your server and try again.'
  if (error instanceof Anthropic.APIError) {
    if (/credit balance/i.test(error.message))
      return 'The Anthropic account behind this key has no credits left.'
    if (/retention/i.test(error.message))
      return 'This model needs an Anthropic account that keeps data for 30 days. Pick another one next to the send button.'
    if (error.status && error.status >= 500)
      return 'Anthropic has a problem right now. Try again in a minute.'
    return 'Anthropic couldn’t answer this. Try again, or start a new chat.'
  }
  return undefined
}

export async function checkKey(access: ClaudeAccess) {
  try {
    await openClaude(access).models.list({ limit: 1 })
  } catch (error) {
    const message = explainProblem(error)
    if (!message) throw error
    throw new HTTPException(422, { message })
  }
}
