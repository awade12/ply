// The browser never sees Claude's reasoning or what the tools answered, only what was asked, said and done.
import type { BetaMessageParam, BetaToolResultBlockParam } from '@anthropic-ai/sdk/resources/beta'
import type { AssistantChat, ChatEntry, ChatStep } from '@tracker/contract'
import type { Database } from '@tracker/database'
import type { Viewer } from '../../account/limit/team-limit.ts'
import type { OpenTools } from '../chat/open-tools.ts'
import { readFileNames } from '../files/file-list.ts'
import { findDocTitles } from './find-titles.ts'
import {
  type Call,
  readBlocks,
  readCalls,
  readCreatedName,
  readFields,
  readText,
} from './read-messages.ts'
import { writeQuestion } from './write-question.ts'

type Described = {
  database: Database
  viewer: Viewer
  messages: BetaMessageParam[]
  tools: OpenTools
  asksFirst: boolean
}

export const declined = 'The person said no. Don’t try it again unless they ask.'

const subjects = ['issue', 'words', 'title', 'name', 'project', 'label', 'template', 'team']

const publicFields = ['isOnRoadmap', 'roadmapTitle', 'roadmapText']

export function needsYes(tools: OpenTools, call: Call, asksFirst: boolean) {
  if (tools.isReading(call.name)) return false
  if (asksFirst || tools.isRemoving(call.name)) return true
  if (call.name !== 'update_issue') return false
  const fields = readFields(call)
  return fields.status === 'done' || publicFields.some((field) => fields[field])
}

function describeStep(
  call: Call,
  result: BetaToolResultBlockParam,
  docTitles: Map<string, string>,
): ChatStep {
  const { id, name: tool } = call
  const fields = readFields(call)
  const subject = subjects.map((field) => fields[field]).find((value) => typeof value === 'string')
  const about = docTitles.get(String(fields.doc)) ?? (subject ? String(subject) : null)
  const step = { kind: 'step' as const, id, tool, about, issue: null }
  if (readText(result) === declined) return { ...step, state: 'declined' }
  if (result.is_error) return { ...step, state: 'failed' }
  const issueName = tool === 'create_issue' && readCreatedName(result)
  if (!issueName) return { ...step, state: 'done' }
  const holder = typeof fields.giveTo === 'string' ? fields.giveTo : null
  const status = holder || fields.inCurrentCycle ? ('todo' as const) : ('backlog' as const)
  const issue = { name: issueName, title: String(fields.title), status, holder }
  return { ...step, state: 'done', issue }
}

export async function describeChat(chat: Described): Promise<AssistantChat> {
  const { database, viewer, messages, tools, asksFirst } = chat
  const calls = messages.flatMap(readCalls)
  const docTitles = await findDocTitles(database, viewer, calls)
  const results = new Map(
    messages
      .flatMap(readBlocks)
      .flatMap((block) =>
        block.type === 'tool_result' ? [[block.tool_use_id, block] as const] : [],
      ),
  )
  const entries = messages.flatMap((message, position): ChatEntry[] => {
    if (message.role === 'system') return []
    if (message.role === 'user') {
      const blocks = readBlocks(message)
      const text = blocks.findLast((block) => block.type === 'text')
      if (!text) return []
      return [{ kind: 'ask', id: `${position}`, text: text.text, files: readFileNames(blocks) }]
    }
    return readBlocks(message).flatMap((block, index): ChatEntry[] => {
      if (block.type === 'text') {
        const text = block.text.trim()
        return text ? [{ kind: 'reply', id: `${position}-${index}`, text }] : []
      }
      if (block.type === 'server_tool_use') {
        const step = { kind: 'step' as const, id: block.id, tool: 'open_files', about: null }
        return [{ ...step, state: 'done', issue: null }]
      }
      const result = block.type === 'tool_use' && results.get(block.id)
      return result ? [describeStep(block, result, docTitles)] : []
    })
  })

  const waiting = readCalls(messages.at(-1))
  const asked = waiting.filter((call) => needsYes(tools, call, asksFirst))
  const questions = await Promise.all(
    asked.map((call) =>
      writeQuestion({ call, title: tools.readTitle(call.name), database, viewer }),
    ),
  )
  const isUnanswered =
    ['user', 'system'].includes(messages.at(-1)?.role ?? '') || waiting.length > 0
  return { entries, questions, isUnfinished: isUnanswered && questions.length === 0 }
}
