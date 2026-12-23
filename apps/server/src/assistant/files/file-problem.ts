// When Claude can't take a file, the question is taken back. Otherwise the file would stay in the chat and break every answer.
import Anthropic from '@anthropic-ai/sdk'
import { explainProblem } from '../key/claude.ts'

const tooLarge = 413

export function describeFileProblem(error: unknown) {
  if (!(error instanceof Anthropic.APIError)) return undefined
  if (error.status === tooLarge || /too long|too large|exceed/i.test(error.message))
    return 'That’s too much to read at once. Add fewer or smaller files.'
  if (!(error instanceof Anthropic.BadRequestError)) return undefined
  if (/credit balance|retention/i.test(error.message)) return explainProblem(error)
  return 'Claude couldn’t open one of these files. A PDF can’t have a password.'
}
