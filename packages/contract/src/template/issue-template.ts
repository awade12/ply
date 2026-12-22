// A template holds the parts of an issue that stay the same each time, so `issue` can be sent on to create one.
import { z } from 'zod'
import { createIssueInput } from '../issue.ts'

export const templateIssue = createIssueInput
  .pick({
    title: true,
    description: true,
    priority: true,
    holderId: true,
    projectId: true,
    labelIds: true,
  })
  .extend({ subIssues: createIssueInput.shape.subIssues.unwrap().default([]) })

const name = z.string().trim().min(1, 'Give the template a name').max(80)

export const createTemplateInput = z.object({ name, issue: templateIssue })
export const updateTemplateInput = createTemplateInput.partial()
export const saveTemplateInput = z.object({ name })

export type TemplateIssue = z.output<typeof templateIssue>
export type CreateTemplateInput = z.output<typeof createTemplateInput>
export type UpdateTemplateInput = z.output<typeof updateTemplateInput>
