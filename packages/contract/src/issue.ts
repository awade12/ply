import { z } from 'zod'
import { repeatInput } from './time/repeat.ts'

export const issueStatuses = ['in-progress', 'in-review', 'todo', 'backlog', 'done'] as const
export const issuePriorities = ['none', 'low', 'medium', 'high', 'urgent'] as const

export type IssueStatus = (typeof issueStatuses)[number]
export type IssuePriority = (typeof issuePriorities)[number]

const holderId = z.string().min(1).nullable()
const nextStep = z.string().trim().max(500).optional()

const projectId = z.uuid().nullable()
const cycleId = z.uuid().nullable()
const parentId = z.uuid().nullable()
const dueOn = z.iso.date().nullable()
const labelIds = z.array(z.uuid()).max(20)
const waitsOnIds = z.array(z.uuid()).max(20, 'An issue can wait on up to 20 others')
const title = z.string().trim().min(1, 'Give the issue a title').max(200)
const description = z.string().trim().max(20_000, 'This description is too long')

const roadmapTitle = z.string().trim().min(1).max(200).nullable()
const roadmapText = z.string().trim().min(1).max(300).nullable()

const subIssue = z.object({
  title,
  description: description.default(''),
  priority: z.enum(issuePriorities).default('none'),
  holderId: holderId.default(null),
  labelIds: labelIds.default([]),
})

export const createIssueInput = z.object({
  title,
  description: description.default(''),
  status: z.enum(issueStatuses).default('todo'),
  priority: z.enum(issuePriorities).default('none'),
  holderId: holderId.default(null),
  projectId: projectId.default(null),
  cycleId: cycleId.default(null),
  parentId: parentId.default(null),
  dueOn: dueOn.default(null),
  labelIds: labelIds.default([]),
  waitsOnIds: waitsOnIds.default([]),
  subIssues: z.array(subIssue).max(50, 'Up to 50 sub-issues at a time').optional(),
  nextStep,
})

export const sendIssueInput = createIssueInput.extend({ id: z.uuid().optional() })

export const passIssueInput = z.object({ holderId, nextStep })

export const updateIssueInput = z
  .object({
    title,
    description,
    status: z.enum(issueStatuses),
    priority: z.enum(issuePriorities),
    position: z.number(),
    projectId,
    cycleId,
    parentId,
    dueOn,
    labelIds,
    waitsOnIds,
    repeat: repeatInput.nullable(),
    isOnRoadmap: z.boolean(),
    roadmapTitle,
    roadmapText,
  })
  .partial()

const manyChanges = z
  .object({
    status: z.enum(issueStatuses),
    projectId,
    cycleId,
    parentId,
    addLabelIds: labelIds,
    removeLabelIds: labelIds,
  })
  .partial()
  .strict()

export const changeIssuesInput = z.object({
  issueIds: z.array(z.uuid()).min(1).max(200, 'Choose up to 200 issues at a time'),
  change: z.union([passIssueInput.strict(), manyChanges]),
})

export const commentInput = z.object({
  text: z.string().trim().min(1).max(10_000, 'This comment is too long'),
})

export const sendCommentInput = commentInput.extend({ key: z.uuid().optional() })

export const reactions = [
  { name: 'thumbs-up', emoji: '👍', label: 'Thumbs up' },
  { name: 'heart', emoji: '❤️', label: 'Heart' },
  { name: 'party', emoji: '🎉', label: 'Party' },
  { name: 'laugh', emoji: '😄', label: 'Laugh' },
  { name: 'eyes', emoji: '👀', label: 'Eyes' },
  { name: 'thanks', emoji: '🙏', label: 'Thanks' },
] as const

export type ReactionName = (typeof reactions)[number]['name']

export const reactionInput = z.object({ name: z.enum(reactions.map(({ name }) => name)) })

export type CreateIssueInput = z.input<typeof createIssueInput>
export type SendIssueInput = z.input<typeof sendIssueInput>
export type SendCommentInput = z.infer<typeof sendCommentInput>
export type PassIssueInput = z.infer<typeof passIssueInput>
export type UpdateIssueInput = z.infer<typeof updateIssueInput>
export type ChangeIssuesInput = z.infer<typeof changeIssuesInput>
