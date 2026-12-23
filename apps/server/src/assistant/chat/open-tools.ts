// The Ply agent uses the same tools as apps that connect through MCP, without leaving the server.
import type { BetaTool, BetaToolResultBlockParam } from '@anthropic-ai/sdk/resources/beta'
import { Client, InMemoryTransport } from '@modelcontextprotocol/client'
import { createToolServer, type ToolServerOptions } from '../../mcp/tool-server.ts'

type ToolCall = { id: string; name: string; input: unknown }

const readableImages = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'] as const

const findImageType = (type: string) => readableImages.find((known) => known === type)

const readInput = (input: unknown): Record<string, unknown> =>
  typeof input === 'object' && input !== null ? { ...input } : {}

export async function openTools(options: ToolServerOptions) {
  const [here, there] = InMemoryTransport.createLinkedPair()
  const server = createToolServer(options)
  const client = new Client({ name: 'ply-agent', version: '1.0.0' })
  await server.connect(there)
  await client.connect(here)
  const { tools } = await client.listTools()
  const isReading = (name: string) =>
    tools.find((tool) => tool.name === name)?.annotations?.readOnlyHint === true
  const isRemoving = (name: string) =>
    tools.find((tool) => tool.name === name)?.annotations?.destructiveHint !== false

  async function run({ id, name, input }: ToolCall): Promise<BetaToolResultBlockParam> {
    const result = { type: 'tool_result' as const, tool_use_id: id }
    try {
      const { content, isError } = await client.callTool({ name, arguments: readInput(input) })
      const blocks = content.map((block) => {
        if (block.type === 'text') return { type: 'text' as const, text: block.text }
        if (block.type === 'resource' && 'blob' in block.resource) {
          const { blob: data } = block.resource
          const source = { type: 'base64' as const, media_type: 'application/pdf' as const, data }
          return { type: 'document' as const, source }
        }
        const mediaType = block.type === 'image' && findImageType(block.mimeType)
        if (!mediaType)
          return { type: 'text' as const, text: 'This kind of picture can’t be read.' }
        const source = { type: 'base64' as const, media_type: mediaType, data: block.data }
        return { type: 'image' as const, source }
      })
      return { ...result, content: blocks, is_error: Boolean(isError) }
    } catch (error) {
      const text = error instanceof Error ? error.message : 'Something went wrong'
      return { ...result, content: text, is_error: true }
    }
  }

  return {
    readTitle: (name: string) => tools.find((tool) => tool.name === name)?.title ?? name,
    instructions: client.getInstructions() ?? '',
    list: tools.map(
      ({ name, description, inputSchema }): BetaTool => ({
        name,
        description,
        input_schema: inputSchema,
        eager_input_streaming: true,
      }),
    ),
    isReading,
    isRemoving,
    run,
    close: () => client.close(),
  }
}

export type OpenTools = Awaited<ReturnType<typeof openTools>>
