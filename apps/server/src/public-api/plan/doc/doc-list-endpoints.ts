import { documentKinds } from '@tracker/contract'
import { z } from 'zod'
import { type ChosenPlace, requirePlace } from '../../../document/document-place.ts'
import { listDocuments } from '../../../document/list-documents.ts'
import { startDoc } from '../../../mcp/docs/write-doc.ts'
import { type Caller, defineEndpoint } from '../../request/endpoint.ts'
import { everything, id, listOf } from '../../request/shapes.ts'
import { docShape, group, showDoc, showWholeDoc, summaryShape, text, title } from './doc-shape.ts'

const params = z.object({ project: id })
const newDoc = z.strictObject({
  title,
  kind: z.enum(documentKinds).default('note'),
  text: text.default(''),
})

async function showDocs({ database, actor }: Caller, chosen: ChosenPlace) {
  const place = await requirePlace(database, chosen, actor.id)
  return everything((await listDocuments(database, place)).map(showDoc))
}

async function writeDoc(caller: Caller, projectId: string | null, body: z.output<typeof newDoc>) {
  const { doc } = await startDoc(caller.database, caller.actor, { ...body, projectId })
  return showWholeDoc(caller, doc)
}

export const docListEndpoints = [
  defineEndpoint({
    method: 'get',
    path: '/docs',
    name: 'listWorkspaceDocs',
    about: 'Lists the notes that belong to the whole workspace, last changed first',
    group,
    answer: listOf(summaryShape),
    run: (caller) => showDocs(caller, { organizationId: caller.actor.organizationId }),
  }),
  defineEndpoint({
    method: 'post',
    path: '/docs',
    name: 'createWorkspaceDoc',
    about: 'Writes a new note that belongs to the whole workspace',
    group,
    body: newDoc,
    answer: docShape,
    isNew: true,
    run: ({ body, ...caller }) => writeDoc(caller, null, body),
  }),
  defineEndpoint({
    method: 'get',
    path: '/projects/{project}/docs',
    name: 'listDocs',
    about: 'Lists a project’s docs without their text, last changed first',
    group,
    params,
    answer: listOf(summaryShape),
    run: ({ params: { project }, ...caller }) => showDocs(caller, { projectId: project }),
  }),
  defineEndpoint({
    method: 'post',
    path: '/projects/{project}/docs',
    name: 'createDoc',
    about: 'Writes a new doc',
    group,
    params,
    body: newDoc,
    answer: docShape,
    isNew: true,
    run: ({ params: { project }, body, ...caller }) => writeDoc(caller, project, body),
  }),
]
