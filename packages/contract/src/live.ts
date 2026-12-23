import { z } from 'zod'

export const eventKinds = [
  'workspace-edited',
  'invite-changed',
  'member-joined',
  'member-changed',
  'member-removed',
  'agent-added',
  'agent-edited',
  'agent-connected',
  'agent-disconnected',
  'agent-seen',
  'team-created',
  'team-edited',
  'issue-created',
  'issue-imported',
  'issue-passed',
  'issue-freed',
  'status-changed',
  'issue-edited',
  'issue-sorted',
  'issue-suggested',
  'issue-deleted',
  'issue-restored',
  'commented',
  'recap-written',
  'cycle-started',
  'cycle-finished',
  'label-created',
  'label-edited',
  'label-deleted',
  'template-saved',
  'template-deleted',
  'project-created',
  'project-edited',
  'project-deleted',
  'project-restored',
  'document-created',
  'document-edited',
  'document-deleted',
  'document-restored',
  'board-turn',
] as const

export type EventKind = (typeof eventKinds)[number]

export const liveEvent = z.object({
  id: z.number().nullable(),
  kind: z.enum(eventKinds),
  organizationId: z.string(),
  teamId: z.string().nullable(),
  projectId: z.string().nullable(),
  issueId: z.string().nullable(),
})

export type LiveEvent = z.infer<typeof liveEvent>
