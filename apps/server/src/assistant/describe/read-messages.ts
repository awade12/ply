// The last text of a message from the person is what they wrote. The text before it tells Claude where they are.
import type {
  BetaContentBlockParam,
  BetaMessageParam,
  BetaToolResultBlockParam,
  BetaToolUseBlockParam,
} from '@anthropic-ai/sdk/resources/beta'
import { z } from 'zod'

export type Call = Pick<BetaToolUseBlockParam, 'id' | 'name' | 'input'>

export const readBlocks = ({ content }: BetaMessageParam): BetaContentBlockParam[] =>
  typeof content === 'string' ? [{ type: 'text', text: content }] : (content ?? [])

export const readCalls = (message: BetaMessageParam | undefined): Call[] =>
  message?.role === 'assistant'
    ? readBlocks(message).filter((block) => block.type === 'tool_use')
    : []

export const readFields = ({ input }: Call): Record<string, unknown> =>
  typeof input === 'object' && input !== null ? { ...input } : {}

export function readText({ content }: BetaToolResultBlockParam) {
  if (typeof content === 'string') return content
  const [first] = content ?? []
  return first?.type === 'text' ? first.text : ''
}

const createdIssue = z.object({ created: z.object({ name: z.string() }) })

export function readCreatedName(result: BetaToolResultBlockParam) {
  try {
    return createdIssue.safeParse(JSON.parse(readText(result))).data?.created.name
  } catch {
    return undefined
  }
}
