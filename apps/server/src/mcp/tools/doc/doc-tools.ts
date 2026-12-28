import { boardContent, documentKinds, type ImageType, pageIcons } from '@tracker/contract'
import { z } from 'zod'
import { notFound, requireImage } from '../../../account/access.ts'
import { requirePlace } from '../../../document/document-place.ts'
import { listDocuments } from '../../../document/list-documents.ts'
import { findDocuments } from '../../../search/find-documents.ts'
import { findIssues } from '../../../search/find-issues.ts'
import { splitWords } from '../../../search/match-words.ts'
import { describeBoard } from '../../board/describe-board.ts'
import { editDoc, readDoc, startDoc, summarizeDoc } from '../../docs/write-doc.ts'
import { summarizeIssue } from '../../place/describe-issue.ts'
import { findByName, refuse } from '../../place/find-by-name.ts'
import { answer, answerWith, changes, name, reads, type ToolKit } from '../tool-kit.ts'

export const docId = z.uuid().describe('The id of the doc, from read_project, list_notes or search')
export const icon = z
  .enum(pageIcons)
  .describe('Its icon. Notes for the whole workspace get one by themselves')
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
          findIssues(database, actor, parts),
          findDocuments(database, actor, parts),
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
        'Notes that belong to the whole workspace instead of a project. A note can hold other notes, and `inside` is the one it sits in. Notes that sit together are listed in their order. Use read_project for the docs of a project.',
      inputSchema: z.object({}),
      annotations: reads,
    },
    () =>
      answer(async () => {
        const { organizationId } = actor
        const place = await requirePlace(database, { organizationId }, actor.id)
        const notes = await listDocuments(database, place)
        return {
          notes: notes.toSorted((one, other) => one.position - other.position).map(summarizeDoc),
        }
      }),
  )

  server.registerTool(
    'read_doc',
    {
      title: 'Read a doc',
      description:
        'The text of a doc as Markdown, and the version you need to change it. A board gives everything on it instead: where each thing is, what the arrows connect, which things sit close together, and which ones are issues. x goes right and y goes down.',
      inputSchema: z.object({ doc: docId }),
      annotations: reads,
    },
    ({ doc }) =>
      answer(async () => {
        const { document, project, names, text: found } = await readDoc(database, actor, doc)
        const {
          version,
          kind,
          isBoard,
          isPinned,
          updatedAt,
          parentId,
          icon: chosen,
          hasCover,
        } = document
        const facts = {
          title: document.title,
          project: project?.name ?? null,
          kind,
          isBoard: isBoard || undefined,
          isPinned,
          updatedAt,
          inside: parentId,
          icon: chosen,
          hasCover: project ? undefined : hasCover,
        }
        if (isBoard) {
          const board = describeBoard(boardContent.parse(document.content), names)
          return { doc, version, ...facts, ...board }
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
      description: `Add a doc to a project, or leave the project out for a note that belongs to the whole workspace. Such a note can go inside another one. Use a decision for something that was settled, and a note for the rest. ${formatting}`,
      inputSchema: z.object({
        project: name.optional().describe('The name of the project, if it belongs to one'),
        title,
        kind: z.enum(documentKinds).default('note'),
        inside: docId.optional().describe('The note to put it in, if it isn’t for a project'),
        icon: icon.optional(),
        text,
      }),
      annotations: changes,
    },
    ({ project, inside, ...input }) =>
      answer(async () => {
        const place = await loadPlace()
        const projectId = project ? findByName(place.projects, 'project', project).id : null
        const created = await startDoc(database, actor, {
          ...input,
          projectId,
          parentId: inside,
        })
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
}
