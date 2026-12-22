import { z } from 'zod'
import { createIssueInput } from '../issue.ts'
import { createLabelInput } from '../plan/label.ts'
import { projectStatuses, updateProjectInput } from '../plan/project.ts'

const { title, description, status, priority, holderId, dueOn } = createIssueInput.shape
const projectName = updateProjectInput.shape.name.unwrap()
const key = z.string().min(1).max(40)
const moment = z.iso.datetime().nullable()

const importedIssue = z.object({
  key,
  title,
  description,
  status,
  priority,
  holderId,
  dueOn,
  creatorId: z.string().min(1).nullable(),
  projectName: projectName.nullable(),
  labelNames: z.array(createLabelInput.shape.name).max(20),
  parentKey: key.nullable(),
  createdAt: moment,
  finishedAt: moment,
})

export const maxImportedAtOnce = 200

export const importIssuesInput = z.object({
  projects: z.array(z.object({ name: projectName, status: z.enum(projectStatuses) })).max(200),
  issues: z.array(importedIssue).min(1).max(maxImportedAtOnce),
})

export const maxWaitsAtOnce = 500

export const importWaitsInput = z.object({
  teamIds: z.array(z.uuid()).min(1).max(100),
  waits: z
    .array(z.object({ key, waitsOnKey: key }))
    .min(1)
    .max(maxWaitsAtOnce),
})

export type ImportedIssue = z.output<typeof importedIssue>
export type ImportIssuesInput = z.output<typeof importIssuesInput>
export type ImportWaitsInput = z.output<typeof importWaitsInput>
