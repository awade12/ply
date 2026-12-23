// The Ply agent. A turn is either something the person asks, their answers to what it wants to do, or another try.
import { z } from 'zod'
import type { IssueStatus } from '../issue.ts'
import { timeZoneName } from '../time/time-zone.ts'

export const chatModels = {
  'claude-fable-5-2': 'Fable 5.2',
  'claude-opus-5-6': 'Opus 5.6',
  'claude-sonnet-5-6': 'Sonnet 5.6',
  'claude-haiku-5-5': 'Haiku 5.5',
} as const

export type ChatModel = keyof typeof chatModels

export const chatModel = z.enum(Object.keys(chatModels) as [ChatModel, ...ChatModel[]])

export const usualChatModel: ChatModel = 'claude-opus-5-6'

export const connectAssistantInput = z.object({
  key: z
    .string()
    .trim()
    .min(20, 'Paste the whole key')
    .max(400, 'Paste only the key')
    .regex(/^[\x21-\x7e]+$/, 'Paste only the key'),
})

export const updateAssistantInput = z
  .object({ isShared: z.boolean(), asksFirst: z.boolean(), model: chatModel })
  .partial()

export const maxChatFiles = 10
export const maxChatFileBytes = 30 * 1024 * 1024

const chatFile = z.object({
  name: z.string().trim().min(1).max(255),
  data: z.string().min(1).describe('The file in base64'),
})

export type ChatFile = z.infer<typeof chatFile>

export const takeTurnInput = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('ask'),
    text: z.string().trim().min(1).max(20_000),
    files: z.array(chatFile).max(maxChatFiles).default([]),
    page: z.string().trim().max(400).optional(),
    timeZone: timeZoneName.default('UTC'),
  }),
  z.object({ kind: z.literal('answer'), answers: z.record(z.string().max(200), z.boolean()) }),
  z.object({ kind: z.literal('again') }),
])

export type UpdateAssistantInput = z.infer<typeof updateAssistantInput>
export type TakeTurnInput = z.infer<typeof takeTurnInput>
export type TurnRequest = z.input<typeof takeTurnInput>

export type ChatStep = {
  kind: 'step'
  id: string
  tool: string
  about: string | null
  state: 'done' | 'failed' | 'declined'
  issue: { name: string; title: string; status: IssueStatus; holder: string | null } | null
}

export type ChatQuestion = {
  id: string
  text: string
  details: { label: string; text: string }[]
  yes: string
  no: string
}

export type ChatEntry =
  | { kind: 'ask'; id: string; text: string; files: string[] }
  | { kind: 'reply'; id: string; text: string }
  | ChatStep

export type AssistantChat = {
  entries: ChatEntry[]
  questions: ChatQuestion[]
  isUnfinished: boolean
}

export type TurnNews =
  { chat: AssistantChat } | { text: string } | { error: string; isUndone?: boolean }
