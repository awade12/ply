import { documentKinds } from '@tracker/contract'
import { z } from 'zod'
import { requireProject } from '../../account/access.ts'
import { arrangeDocument, deleteDocument } from '../../document/change-document.ts'
import { restoreDocument } from '../../document/deleted/restore-document.ts'
import { listDocuments } from '../../document/list-documents.ts'
import { editDoc, readDoc, startDoc } from '../../mcp/docs/write-doc.ts'
import { type Caller, defineEndpoint } from '../request/endpoint.ts'
import { everything, formatMoment, id, listOf, moment, personId } from '../request/shapes.ts'

const group = 'Docs'
const params = z.object({ doc: id })
const title = z.string().trim().min(1).max(200)
const text = z.string().max(200_000).describe('Markdown. [[APP-21]] on its own line shows an issue')

const summaryShape = z
  .object({
    id,
    projectId: id,
    title: z.string(),
    kind: z.enum(documentKinds),
    isPinned: z.boolean(),
    version: z.number().int().describe('Goes up with every save'),
    creatorId: personId.nullable(),
    editorId: personId.nullable(),
    createdAt: moment,
    updatedAt: moment,
  })
  .meta({ id: 'DocSummary' })

const docShape = z.object({ ...summaryShape.shape, text }).meta({ id: 'Doc' })

type Row = Awaited<ReturnType<typeof listDocuments>>[number]

const showDoc = (row: Row) => ({
  ...row,
  createdAt: formatMoment(row.createdAt),
  updatedAt: formatMoment(row.updatedAt),
})

async function showWholeDoc({ database, actor }: Caller, docId: string) {
  const { document, text: written } = await readDoc(database, actor, docId)
  return { ...showDoc(document), text: written }
}

export const docEndpoints = [
  defineEndpoint({
    method: 'get',
    path: '/projects/{project}/docs',
    name: 'listDocs',
    about: 'Lists a project’s docs without their text, last changed first',
    group,
    params: z.object({ project: id }),
    answer: listOf(summaryShape),
    run: async ({ params: { project }, database, actor }) => {
      await requireProject(database, project, actor.id)
      return everything((await listDocuments(database, project)).map(showDoc))
    },
  }),
  defineEndpoint({
    method: 'post',
    path: '/projects/{project}/docs',
    name: 'createDoc',
    about: 'Writes a new doc',
    group,
    params: z.object({ project: id }),
    body: z.strictObject({
      title,
      kind: z.enum(documentKinds).default('note'),
      text: text.default(''),
    }),
    answer: docShape,
    isNew: true,
    run: async ({ params: { project }, body, ...caller }) => {
      const input = { ...body, projectId: project }
      const { doc } = await startDoc(caller.database, caller.actor, input)
      return showWholeDoc(caller, doc)
    },
  }),
  defineEndpoint({
    method: 'get',
    path: '/docs/{doc}',
    name: 'getDoc',
    about: 'Reads a doc with its text',
    group,
    params,
    answer: docShape,
    run: ({ params: { doc }, ...caller }) => showWholeDoc(caller, doc),
  }),
  defineEndpoint({
    method: 'patch',
    path: '/docs/{doc}',
    name: 'updateDoc',
    about: 'Changes a doc. Send the version you read, and a newer one is never overwritten',
    group,
    params,
    body: z
      .strictObject({
        title,
        text,
        version: z.number().int().positive(),
        kind: z.enum(documentKinds),
        isPinned: z.boolean(),
      })
      .partial()
      .refine(
        (change) =>
          change.version !== undefined || (change.title === undefined && change.text === undefined),
        {
          path: ['version'],
          message: 'Send the version you read when you change the title or text',
        },
      ),
    answer: docShape,
    run: async ({ params: { doc }, body, ...caller }) => {
      const { database, actor } = caller
      const { version, title: newTitle, text: newText, ...arranged } = body
      if (version !== undefined && (newTitle !== undefined || newText !== undefined)) {
        await editDoc(database, actor, doc, { version, title: newTitle, text: newText })
      }
      if (Object.keys(arranged).length > 0) await arrangeDocument(database, actor.id, doc, arranged)
      return showWholeDoc(caller, doc)
    },
  }),
  defineEndpoint({
    method: 'delete',
    path: '/docs/{doc}',
    name: 'deleteDoc',
    about: 'Deletes a doc. It can be restored for 30 days',
    group,
    params,
    run: async ({ params: { doc }, database, actor }) => {
      await deleteDocument(database, actor.id, doc)
    },
  }),
  defineEndpoint({
    method: 'post',
    path: '/docs/{doc}/restore',
    name: 'restoreDoc',
    about: 'Brings a deleted doc back',
    group,
    params,
    answer: docShape,
    run: async ({ params: { doc }, ...caller }) => {
      await restoreDocument(caller.database, caller.actor.id, doc)
      return showWholeDoc(caller, doc)
    },
  }),
]
