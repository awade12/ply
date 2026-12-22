import { documentKinds } from '@tracker/contract'
import { z } from 'zod'
import { arrangeDocument, deleteDocument } from '../../../document/change-document.ts'
import { restoreDocument } from '../../../document/deleted/restore-document.ts'
import { editDoc } from '../../../mcp/docs/write-doc.ts'
import { defineEndpoint } from '../../request/endpoint.ts'
import { id } from '../../request/shapes.ts'
import {
  docShape,
  group,
  hasCover,
  icon,
  parentId,
  showWholeDoc,
  text,
  title,
} from './doc-shape.ts'

const params = z.object({ doc: id })

export const docEndpoints = [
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
        icon,
        hasCover,
        parentId,
        beforeId: id
          .nullable()
          .describe('Places it before another note in the same list, or last with null'),
        projectId: id
          .nullable()
          .describe('Moves the doc to a project, or to the whole workspace with null'),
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
    about: 'Deletes a doc and the notes inside it. They can be restored for 30 days',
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
    about: 'Brings a deleted doc back, with the notes that were deleted with it',
    group,
    params,
    answer: docShape,
    run: async ({ params: { doc }, ...caller }) => {
      await restoreDocument(caller.database, caller.actor.id, doc)
      return showWholeDoc(caller, doc)
    },
  }),
]
