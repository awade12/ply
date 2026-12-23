// Claude opens most files with code, in a closed container at Anthropic. A chat gets that tool with its first such file.
// It's added at the end, because changing the tools a chat started with would undo Claude's reasoning.
import type { BetaMessageParam } from '@anthropic-ai/sdk/resources/beta'

const advice =
  'The files they just added that you can’t see here are in your code container. Open them there. The container can’t reach Ply or the internet, and people can’t get files out of it, so put what they need in your answer or in Ply.'

export const fileTool: BetaMessageParam = {
  role: 'system',
  content: [
    {
      type: 'tool_addition',
      tool: {
        type: 'tool_definition',
        definition: { type: 'code_execution_20250825', name: 'code_execution' },
      },
    },
    { type: 'text', text: advice },
  ],
}

export const hasFileTool = (messages: BetaMessageParam[]) =>
  messages.some(({ role }) => role === 'system')
