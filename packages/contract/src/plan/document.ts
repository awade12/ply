import { z } from 'zod'

export const documentKinds = ['note', 'decision'] as const
export const keepDeletedDays = 30

export type DocumentKind = (typeof documentKinds)[number]

const maxContentLength = 1_000_000

const title = z.string().trim().max(200)

export const createDocumentInput = z.object({
  kind: z.enum(documentKinds).default('note'),
  title: title.default(''),
})

export const arrangeDocumentInput = z
  .object({ kind: z.enum(documentKinds), isPinned: z.boolean(), projectId: z.uuid().nullable() })
  .partial()

export const saveDocumentInput = z.object({
  title,
  content: z
    .looseObject({ type: z.literal('doc') })
    .refine(
      (content) => JSON.stringify(content).length <= maxContentLength,
      'This doc is too long',
    ),
  version: z.number().int().positive(),
})

export type CreateDocumentInput = z.input<typeof createDocumentInput>
export type ArrangeDocumentInput = z.infer<typeof arrangeDocumentInput>
export type SaveDocumentInput = z.infer<typeof saveDocumentInput>
