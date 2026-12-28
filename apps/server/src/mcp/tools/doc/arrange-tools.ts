import { documentKinds } from '@tracker/contract'
import { z } from 'zod'
import { arrangeDocument, deleteDocument } from '../../../document/change-document.ts'
import { listDeletedDocuments } from '../../../document/deleted/restore-document.ts'
import { requirePlace } from '../../../document/document-place.ts'
import { restoreDoc } from '../../docs/restore-doc.ts'
import { requireOwnDoc } from '../../docs/write-doc.ts'
import { findByName } from '../../place/find-by-name.ts'
import { answer, changes, name, reads, removes, type ToolKit } from '../tool-kit.ts'
import { docId, icon } from './doc-tools.ts'

export function addArrangeTools({ server, database, actor, loadPlace }: ToolKit) {
  server.registerTool(
    'arrange_doc',
    {
      title: 'Pin, move or order a doc, or change its kind, icon or cover',
      description:
        'Pinned docs come first in the list of a project. A doc can move to another project, or become a note for the whole workspace. Such a note can go inside another one, and the pages in it come along. Notes keep the order people gave them, so only reorder them when asked.',
      inputSchema: z.object({
        doc: docId,
        isPinned: z.boolean().optional(),
        kind: z.enum(documentKinds).optional(),
        project: name
          .nullable()
          .optional()
          .describe('The project to move it to, or null for the whole workspace'),
        inside: docId
          .nullable()
          .optional()
          .describe('The note to put it in, or null for the top of the list'),
        before: docId
          .nullable()
          .optional()
          .describe(
            'The note it should come before, or null for last. Send `inside` too when that note sits somewhere else',
          ),
        icon: icon.nullable().optional(),
        hasCover: z
          .boolean()
          .optional()
          .describe('Whether a note for the whole workspace shows a cover above its title'),
      }),
      annotations: { ...changes, idempotentHint: true },
    },
    ({ doc, project, inside, before, ...looks }) =>
      answer(async () => {
        await requireOwnDoc(database, actor, doc)
        const projectId = project
          ? findByName((await loadPlace()).projects, 'project', project).id
          : project
        const place = { projectId, parentId: inside, beforeId: before }
        await arrangeDocument(database, actor.id, doc, { ...looks, ...place })
        return 'Saved.'
      }),
  )

  server.registerTool(
    'delete_doc',
    {
      title: 'Delete a doc',
      description:
        'Only when a person asked for it, or to clean up your own mistake. The pages inside it go too. restore_doc brings them back for 30 days.',
      inputSchema: z.object({ doc: docId }),
      annotations: removes,
    },
    ({ doc }) =>
      answer(async () => {
        await requireOwnDoc(database, actor, doc)
        await deleteDocument(database, actor.id, doc)
        return 'Deleted.'
      }),
  )

  server.registerTool(
    'list_deleted_docs',
    {
      title: 'List deleted docs',
      description:
        'Docs of a project that can still be restored, or notes for the whole workspace when you leave the project out. Pages deleted along with the one around them are not listed.',
      inputSchema: z.object({ project: name.optional().describe('The name of the project') }),
      annotations: reads,
    },
    ({ project }) =>
      answer(async () => {
        const { projects, people } = await loadPlace()
        const { organizationId } = actor
        const chosen = project
          ? { projectId: findByName(projects, 'project', project).id }
          : { organizationId }
        const place = await requirePlace(database, chosen, actor.id)
        const deleted = await listDeletedDocuments(database, place)
        return {
          deleted: deleted.map(({ id, title, kind, deletedAt, deleterId }) => ({
            doc: id,
            title,
            kind,
            deletedAt,
            deletedBy: people.find((person) => person.id === deleterId)?.name,
          })),
        }
      }),
  )

  server.registerTool(
    'restore_doc',
    {
      title: 'Restore a deleted doc',
      description:
        'Brings back a doc, with the pages that were deleted with it. Only when a person asked for it, or to undo your own mistake.',
      inputSchema: z.object({
        doc: z.uuid().describe('The id of the doc, from list_deleted_docs'),
      }),
      annotations: changes,
    },
    ({ doc }) =>
      answer(async () => {
        await restoreDoc(database, actor, doc)
        return 'Restored.'
      }),
  )
}
