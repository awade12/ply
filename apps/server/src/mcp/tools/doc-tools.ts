import { documentKinds, type ImageType } from '@tracker/contract'
import { z } from 'zod'
import { notFound, requireImage } from '../../account/access.ts'
import { arrangeDocument, deleteDocument } from '../../document/change-document.ts'
import { listDocuments } from '../../document/list-documents.ts'
import { findDocuments } from '../../search/find-documents.ts'
import { findIssues } from '../../search/find-issues.ts'
import { splitWords } from '../../search/match-words.ts'
import { editDoc, readDoc, requireOwnDoc, startDoc, summarizeDoc } from '../docs/write-doc.ts'
import { summarizeIssue } from '../place/describe-issue.ts'
import { findByName, refuse } from '../place/find-by-name.ts'
import { answer, answerWith, changes, name, reads, removes, type ToolKit } from './tool-kit.ts'

const docId = z.uuid().describe('The id of the doc, from read_project, list_notes or search')
const text = z.string().max(200_000)
const title = z.string().trim().min(1).max(200)
const maxShownBytes = 3 * 1024 * 1024
const hiddenType: ImageType = 'image/avif'
const formatting =
  'Markdown with headings, lists, checklists, quotes, links and code. No tables. Put [[APP-12]] on its own line to show an issue. In a project, it must be one of that project’s issues.'

export function addDocTools({ server, database, actor, loadPlace }: ToolKit) {
  server.registerTool(
    'search',
    {
      title: 'Search',
      description:
        'Find issues by name or title, and docs by title or text. Every word must match.',
      inputSchema: z.object({ words: name }),
      annotations: reads,
    },
    ({ words }) =>
      answer(async () => {
        const parts = splitWords(words)
        const [issues, docs, place] = await Promise.all([
          findIssues(database, actor.organizationId, parts),
          findDocuments(database, actor.organizationId, parts),
          loadPlace(),
        ])
        if (issues.length + docs.length === 0) return 'Nothing matches.'
        return {
          issues: issues.map((issue) => summarizeIssue(issue, place)),
          docs: docs.map(({ id, title: found, kind, line, projectId }) => ({
            doc: id,
            title: found,
            kind,
            line,
            project: place.projects.find((project) => project.id === projectId)?.name,
          })),
        }
      }),
  )

  server.registerTool(
    'list_notes',
    {
      title: 'List the workspace’s notes',
      description:
        'Notes that belong to the whole workspace instead of a project. Use read_project for the docs of a project.',
      inputSchema: z.object({}),
      annotations: reads,
    },
    () =>
      answer(async () => {
        const place = { organizationId: actor.organizationId, projectId: null }
        return { notes: (await listDocuments(database, place)).map(summarizeDoc) }
      }),
  )

  server.registerTool(
    'read_doc',
    {
      title: 'Read a doc',
      description: 'The text of a doc as Markdown, and the version you need to change it.',
      inputSchema: z.object({ doc: docId }),
      annotations: reads,
    },
    ({ doc }) =>
      answer(async () => {
        const { document, project, text: found } = await readDoc(database, actor, doc)
        const { version, kind, isPinned, updatedAt } = document
        const facts = {
          title: document.title,
          project: project?.name ?? null,
          kind,
          isPinned,
          updatedAt,
        }
        return { doc, version, ...facts, text: found }
      }),
  )

  server.registerTool(
    'read_image',
    {
      title: 'Look at a picture',
      description:
        'Shows a picture from an issue, a comment or a doc. They are written there as ![caption](/api/images/id).',
      inputSchema: z.object({ image: z.uuid().describe('The id at the end of its address') }),
      annotations: reads,
    },
    ({ image }) =>
      answerWith(async () => {
        const { image: found, organizationId } = await requireImage(database, image, actor.id)
        if (organizationId !== actor.organizationId) throw notFound()
        if (found.type === hiddenType || found.bytes.length > maxShownBytes) {
          throw refuse('This picture can only be opened in Ply')
        }
        const data = Buffer.from(found.bytes).toString('base64')
        return { type: 'image' as const, data, mimeType: found.type }
      }),
  )

  server.registerTool(
    'create_doc',
    {
      title: 'Write a new doc',
      description: `Add a doc to a project, or leave the project out for a note that belongs to the whole workspace. Use a decision for something that was settled, and a note for the rest. ${formatting}`,
      inputSchema: z.object({
        project: name.optional().describe('The name of the project, if it belongs to one'),
        title,
        kind: z.enum(documentKinds).default('note'),
        text,
      }),
      annotations: changes,
    },
    ({ project, ...input }) =>
      answer(async () => {
        const place = await loadPlace()
        const projectId = project ? findByName(place.projects, 'project', project).id : null
        const created = await startDoc(database, actor, { ...input, projectId })
        const page = projectId ? `projects/${projectId}/docs` : 'notes'
        return { ...created, link: `${place.home}/${page}?doc=${created.doc}` }
      }),
  )

  server.registerTool(
    'update_doc',
    {
      title: 'Change a doc',
      description: `Read the doc first and pass its version, so you never undo someone else’s work. Use addToEnd to add something, or text to replace everything. Older versions are kept. ${formatting}`,
      inputSchema: z.object({
        doc: docId,
        version: z.number().int().positive(),
        title: title.optional(),
        text: text.optional(),
        addToEnd: text.min(1).optional(),
      }),
      annotations: changes,
    },
    ({ doc, ...change }) => answer(() => editDoc(database, actor, doc, change)),
  )

  server.registerTool(
    'arrange_doc',
    {
      title: 'Pin or move a doc, or change its kind',
      description:
        'Pinned docs come first in their list. A doc can move to another project, or become a note for the whole workspace.',
      inputSchema: z.object({
        doc: docId,
        isPinned: z.boolean().optional(),
        kind: z.enum(documentKinds).optional(),
        project: name
          .nullable()
          .optional()
          .describe('The project to move it to, or null for the whole workspace'),
      }),
      annotations: { ...changes, idempotentHint: true },
    },
    ({ doc, project, ...looks }) =>
      answer(async () => {
        await requireOwnDoc(database, actor, doc)
        const projectId = project
          ? findByName((await loadPlace()).projects, 'project', project).id
          : project
        const change = projectId === undefined ? looks : { ...looks, projectId }
        await arrangeDocument(database, actor.id, doc, change)
        return 'Saved.'
      }),
  )

  server.registerTool(
    'delete_doc',
    {
      title: 'Delete a doc',
      description:
        'Only when a person asked for it, or to clean up your own mistake. People can restore it for a while.',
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
}
