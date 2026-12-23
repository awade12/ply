import { documentKinds, pageIcons } from '@tracker/contract'
import { z } from 'zod'
import type { listDocuments } from '../../../document/list-documents.ts'
import { readDoc } from '../../../mcp/docs/write-doc.ts'
import type { Caller } from '../../request/endpoint.ts'
import { formatMoment, id, moment, personId } from '../../request/shapes.ts'

export const group = 'Docs'
export const title = z.string().trim().min(1).max(200)
export const text = z
  .string()
  .max(200_000)
  .describe('Markdown. [[APP-21]] on its own line shows an issue')

export const parentId = id
  .nullable()
  .describe('The note it sits in. Only notes for the whole workspace can hold others')
export const icon = z.enum(pageIcons).nullable()
export const hasCover = z
  .boolean()
  .describe('Whether a workspace note shows a cover. Docs in a project never do')

export const summaryShape = z
  .object({
    id,
    projectId: id.nullable().describe('Null for a note that belongs to the whole workspace'),
    title: z.string(),
    kind: z.enum(documentKinds),
    isBoard: z
      .boolean()
      .describe(
        'Whether people draw on it. The text of a board is the words on it, and can’t be sent',
      ),
    isPinned: z.boolean(),
    parentId,
    icon,
    hasCover,
    version: z.number().int().describe('Goes up with every save'),
    creatorId: personId.nullable(),
    editorId: personId.nullable(),
    createdAt: moment,
    updatedAt: moment,
  })
  .meta({ id: 'DocSummary' })

export const docShape = z.object({ ...summaryShape.shape, text }).meta({ id: 'Doc' })

type Row = Awaited<ReturnType<typeof listDocuments>>[number]

export const showDoc = (row: Row) => ({
  ...row,
  createdAt: formatMoment(row.createdAt),
  updatedAt: formatMoment(row.updatedAt),
})

export async function showWholeDoc({ database, actor }: Caller, docId: string) {
  const { document, text: written } = await readDoc(database, actor, docId)
  return { ...showDoc(document), text: written }
}
