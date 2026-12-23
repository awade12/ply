// Only notes of the whole workspace can hold pages. `beforeId` places a page before another in the same list, and null puts it last.
import { z } from 'zod'
import { boardContent } from './board.ts'
import { pageIcons } from './page-icon.ts'

export const documentKinds = ['note', 'decision'] as const
export const keepDeletedDays = 30

export type DocumentKind = (typeof documentKinds)[number]

const maxContentLength = 1_000_000

const icon = z.enum(pageIcons).nullable()
const parentId = z.uuid().nullable()
const title = z.string().trim().max(200)

export const createDocumentInput = z.object({
  kind: z.enum(documentKinds).default('note'),
  title: title.default(''),
  parentId: parentId.optional(),
  icon: icon.optional(),
  isBoard: z.boolean().default(false),
})

export const arrangeDocumentInput = z
  .object({
    kind: z.enum(documentKinds),
    isPinned: z.boolean(),
    projectId: z.uuid().nullable(),
    parentId,
    beforeId: z.uuid().nullable(),
    icon,
    hasCover: z.boolean(),
    coverImageId: z.uuid().nullable(),
  })
  .partial()

const docContent = z
  .looseObject({ type: z.literal('doc') })
  .refine((content) => JSON.stringify(content).length <= maxContentLength, 'This doc is too long')

export const saveDocumentInput = z.object({
  title,
  content: z.discriminatedUnion('type', [docContent, boardContent]),
  version: z.number().int().positive(),
})

export type CreateDocumentInput = z.input<typeof createDocumentInput>
export type ArrangeDocumentInput = z.infer<typeof arrangeDocumentInput>
export type SaveDocumentInput = z.infer<typeof saveDocumentInput>
