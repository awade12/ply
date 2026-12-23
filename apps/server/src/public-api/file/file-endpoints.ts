import { addFileInput } from '@tracker/contract'
import { z } from 'zod'
import { requireFile, requireIssue } from '../../account/access.ts'
import { addFile, listFiles, removeFile, requireStorage } from '../../file/issue-files.ts'
import { readUpload } from '../../file/routes.ts'
import { sendFile } from '../../file/send-file.ts'
import { findIssueId, issueParams } from '../issue/issue-endpoints.ts'
import { defineEndpoint } from '../request/endpoint.ts'
import { everything, formatMoment, id, listOf, moment, personId } from '../request/shapes.ts'

const group = 'Files'
const params = z.object({ file: id })

const fileShape = z
  .object({
    id,
    issueId: id,
    name: z.string(),
    type: z.string().describe('Like application/pdf'),
    size: z.int().describe('In bytes'),
    uploaderId: personId.nullable(),
    createdAt: moment,
  })
  .meta({ id: 'File' })

type Row = Awaited<ReturnType<typeof listFiles>>[number]

const showFile = (row: Row, issueId: string): z.input<typeof fileShape> => ({
  ...row,
  issueId,
  createdAt: formatMoment(row.createdAt),
})

export const fileEndpoints = [
  defineEndpoint({
    method: 'get',
    path: '/issues/{issue}/files',
    name: 'listFiles',
    about: 'Lists the files on an issue, oldest first',
    group,
    params: issueParams,
    answer: listOf(fileShape),
    run: async ({ params: { issue }, ...caller }) => {
      const issueId = await findIssueId(caller, issue)
      await requireIssue(caller.database, issueId, caller.actor.id)
      const files = await listFiles(caller.database, issueId)
      return everything(files.map((file) => showFile(file, issueId)))
    },
  }),
  defineEndpoint({
    method: 'post',
    path: '/issues/{issue}/files',
    name: 'addFile',
    about: 'Adds a file. Send the file itself, and its name as ?name=',
    group,
    params: issueParams,
    query: z.strictObject(addFileInput.shape),
    takesFile: true,
    answer: fileShape,
    isNew: true,
    run: async ({ params: { issue }, query: { name }, ...caller }) => {
      const issueId = await findIssueId(caller, issue)
      const file = { name, ...readUpload(caller.request, caller.maxMegabytes) }
      const { id: createdId } = await addFile(caller, caller.actor.id, issueId, file)
      const { file: created } = await requireFile(caller.database, createdId, caller.actor.id)
      return showFile(created, issueId)
    },
  }),
  defineEndpoint({
    method: 'get',
    path: '/files/{file}',
    name: 'getFile',
    about: 'Downloads a file',
    group,
    params,
    sendsFile: '*/*',
    run: async ({ params, database, storage, actor, request }) => {
      const { file } = await requireFile(database, params.file, actor.id)
      const range = request.headers.get('range') ?? undefined
      return sendFile(requireStorage(storage), file, { range, isDownload: true })
    },
  }),
  defineEndpoint({
    method: 'delete',
    path: '/files/{file}',
    name: 'deleteFile',
    about: 'Removes a file from its issue',
    group,
    params,
    run: ({ params, database, actor }) => removeFile(database, actor.id, params.file),
  }),
]
