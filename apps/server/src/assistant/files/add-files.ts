// Pictures, PDFs and short text go to Claude inside the message. Other files are uploaded to the Anthropic account
// behind the key, and deleted there with the chat. If that fails, they disappear by themselves after 90 days.
import { toFile } from '@anthropic-ai/sdk'
import type { BetaContentBlockParam, BetaMessageParam } from '@anthropic-ai/sdk/resources/beta'
import { type ChatFile, maxChatFileBytes } from '@tracker/contract'
import { HTTPException } from 'hono/http-exception'
import { readBlocks } from '../describe/read-messages.ts'
import { type ClaudeAccess, explainProblem, openClaude } from '../key/claude.ts'
import { writeFileNames } from './file-list.ts'
import { fileTool, hasFileTool } from './file-tool.ts'
import { sortFile } from './sort-file.ts'

const daySeconds = 86_400
const keptDays = 90
const maxPictureBytes = 7 * 1024 * 1024
const maxChatLength = 100 * 1024 * 1024
const refusedInNames = /[<>:"|?*\\/\p{Cc}]/gu

const refuse = (message: string) => new HTTPException(422, { message })

async function uploadFile(access: ClaudeAccess, name: string, bytes: Uint8Array) {
  const file = await toFile(bytes, name.replace(refusedInNames, '_'))
  const { id } = await openClaude(access)
    .files.upload({ file, expires_in_seconds: keptDays * daySeconds })
    .catch((error) => {
      if (!explainProblem(error)) throw error
      throw refuse(`Anthropic didn’t take ${name}. Its account may not allow files like this.`)
    })
  return id
}

async function writeBlock(
  access: ClaudeAccess,
  { name, data }: ChatFile,
): Promise<BetaContentBlockParam> {
  const bytes = Buffer.from(data, 'base64')
  if (bytes.length === 0) throw refuse(`${name} is empty`)
  const sorted = sortFile(bytes)
  const encoded = { type: 'base64' as const, data: bytes.toString('base64') }
  if (sorted.kind === 'picture') {
    if (bytes.length > maxPictureBytes) throw refuse(`${name} is too big. Pictures can be 7 MB`)
    return { type: 'image', source: { ...encoded, media_type: sorted.type } }
  }
  if (sorted.kind === 'pdf') {
    return {
      type: 'document',
      title: name,
      source: { ...encoded, media_type: 'application/pdf' },
    }
  }
  if (sorted.kind === 'text') {
    const source = { type: 'text' as const, media_type: 'text/plain' as const, data: sorted.text }
    return { type: 'document', title: name, source }
  }
  return { type: 'container_upload', file_id: await uploadFile(access, name, bytes) }
}

export async function addFiles(
  access: ClaudeAccess,
  messages: BetaMessageParam[],
  files: ChatFile[],
) {
  if (files.length === 0) return { blocks: [] }
  const newLength = files.reduce((sum, { data }) => sum + data.length, 0)
  if (newLength > (maxChatFileBytes * 4) / 3 + 1024) {
    throw refuse('Files can be up to 30 MB together')
  }
  if (JSON.stringify(messages).length + newLength > maxChatLength) {
    throw refuse('This chat has too many files. Start a new one.')
  }
  const blocks: BetaContentBlockParam[] = [
    { type: 'text', text: writeFileNames(files.map(({ name }) => name)) },
  ]
  for (const file of files) blocks.push(await writeBlock(access, file))
  const needsTool = blocks.some(({ type }) => type === 'container_upload')
  return { blocks, tool: needsTool && !hasFileTool(messages) ? fileTool : undefined }
}

export async function closeFiles(access: ClaudeAccess, messages: BetaMessageParam[]) {
  const ids = messages
    .flatMap(readBlocks)
    .flatMap((block) => (block.type === 'container_upload' ? [block.file_id] : []))
  const claude = openClaude(access)
  await Promise.allSettled(ids.map((id) => claude.files.delete(id)))
}
