import { fileName } from '@tracker/contract'
import { z } from 'zod'
import { notFound, requireFile } from '../../account/access.ts'
import { sortFile } from '../../assistant/files/sort-file.ts'
import { addFile, requireStorage } from '../../file/issue-files.ts'
import { refuse } from '../place/find-by-name.ts'
import { takeTurn } from '../turn/take-turn.ts'
import { answer, answerWith, changes, issueName, reads, type ToolKit } from './tool-kit.ts'

const maxShownBytes = 3 * 1024 * 1024
const longestText = 200_000

export function addFileTools({ server, database, storage, actor }: ToolKit) {
  server.registerTool(
    'read_file',
    {
      title: 'Open a file',
      description:
        'Opens a picture, PDF or text file that was added to an issue, up to 3 MB. read_issue lists them.',
      inputSchema: z.object({ file: z.uuid().describe('The id of the file, from read_issue') }),
      annotations: reads,
    },
    ({ file: id }) =>
      answerWith(async () => {
        const { file, team } = await requireFile(database, id, actor.id)
        if (team.organizationId !== actor.organizationId) throw notFound()
        if (file.size > maxShownBytes) throw refuse('This file is too large to open here')
        const stored = await requireStorage(storage).open(id)
        const bytes = new Uint8Array(await stored.arrayBuffer())
        const sorted = sortFile(bytes)
        if (sorted.kind === 'text') return { type: 'text' as const, text: sorted.text }
        const data = Buffer.from(bytes).toString('base64')
        if (sorted.kind === 'picture') {
          return { type: 'image' as const, data, mimeType: sorted.type }
        }
        if (sorted.kind === 'pdf') {
          const resource = { uri: `ply://files/${id}`, mimeType: 'application/pdf', blob: data }
          return { type: 'resource' as const, resource }
        }
        throw refuse('Only pictures, PDFs and text can be opened here. A person can open it in Ply')
      }),
  )

  server.registerTool(
    'add_file',
    {
      title: 'Add a file to an issue',
      description:
        'Adds a text file you write, like a report, a log or a CSV. Use add_comment for something short.',
      inputSchema: z.object({
        issue: issueName,
        name: fileName.describe('With its ending, like prices.csv'),
        text: z.string().min(1).max(longestText),
      }),
      annotations: changes,
    },
    ({ issue, name, text }) =>
      answer(async () => {
        const issueId = await takeTurn(database, actor, issue, async (_, turn) => turn.id)
        const body = new TextEncoder().encode(text)
        const file = { name, type: 'text/plain', size: body.length, body }
        const { id } = await addFile({ database, storage }, actor.id, issueId, file)
        return { added: name, file: id }
      }),
  )
}
