import type { McpServer } from '@modelcontextprotocol/server'
import type { Database } from '@tracker/database'
import { HTTPException } from 'hono/http-exception'
import { z } from 'zod'
import type { Actor } from '../actor.ts'
import type { Place } from '../place/load-place.ts'

export type ToolKit = {
  server: McpServer
  database: Database
  actor: Actor
  loadPlace: () => Promise<Place>
}

export const reads = { readOnlyHint: true, openWorldHint: false }
export const changes = { readOnlyHint: false, destructiveHint: false, openWorldHint: false }

export const removes = { ...changes, destructiveHint: true }

export const issueFormatting =
  'Markdown with headings, lists, checklists, quotes, links and code. No tables.'

export const name = z.string().trim().min(1).max(200)
export const teamCode = name
  .optional()
  .describe('The short code of a team, like APP. Needed if there are several teams')

export const issueName = z
  .string()
  .regex(/^\s*[a-z][a-z0-9]{1,4}-\d{1,9}\s*$/i, 'Use a name like APP-12')
  .describe('The name of the issue, like APP-12')

type Picture = { type: 'image'; data: string; mimeType: string }

export function answer(work: () => Promise<unknown>) {
  return answerWith(async () => {
    const result = await work()
    const text = typeof result === 'string' ? result : JSON.stringify(result, null, 2)
    return { type: 'text' as const, text }
  })
}

export async function answerWith(work: () => Promise<Picture | { type: 'text'; text: string }>) {
  try {
    return { content: [await work()] }
  } catch (error) {
    if (!(error instanceof HTTPException)) console.error(error)
    const text = error instanceof HTTPException ? error.message : 'Something went wrong'
    return { content: [{ type: 'text' as const, text }], isError: true }
  }
}
