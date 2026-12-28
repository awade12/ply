// A person can belong to several workspaces, but each connection only reaches one.
import type { JSONContent } from '@tiptap/core'
import { boardContent, type DocumentKind, listBoardWords, type PageIcon } from '@tracker/contract'
import {
  and,
  type Database,
  type document,
  eq,
  inArray,
  issue,
  type Transaction,
  team,
} from '@tracker/database'
import { notFound, requireDocument } from '../../account/access.ts'
import { isTeamSeen } from '../../account/limit/team-limit.ts'
import { createDocument } from '../../document/change-document.ts'
import type { DocumentPlace } from '../../document/document-place.ts'
import { saveDocument } from '../../document/save-document.ts'
import type { Actor } from '../actor.ts'
import { listBoardIssues } from '../board/describe-board.ts'
import { refuse } from '../place/find-by-name.ts'
import { findIssue } from '../place/find-issue.ts'
import { changeBlocks, readMarkdown, requireValid, writeMarkdown } from './convert-doc.ts'

function listBlocks(content: JSONContent, type: string) {
  const found: JSONContent[] = []
  changeBlocks(content, (block) => {
    if (block.type === type) found.push(block)
    return block
  })
  return found
}

async function nameIssues(
  reader: Database | Transaction,
  { id: actorId, organizationId }: Actor,
  ids: string[],
) {
  if (ids.length === 0) return new Map<string, string>()
  const rows = await reader
    .select({ id: issue.id, code: team.code, number: issue.number })
    .from(issue)
    .innerJoin(team, eq(team.id, issue.teamId))
    .where(
      and(inArray(issue.id, ids), eq(team.organizationId, organizationId), isTeamSeen(actorId)),
    )
  return new Map(rows.map(({ id, code, number }) => [id, `${code}-${number}`]))
}

type DocRow = Pick<
  typeof document.$inferSelect,
  'id' | 'title' | 'kind' | 'isBoard' | 'isPinned' | 'updatedAt' | 'parentId' | 'icon'
>

export const summarizeDoc = ({ id, ...row }: DocRow) => {
  const { title, kind, isBoard, isPinned, updatedAt, parentId, icon } = row
  return {
    doc: id,
    title,
    kind,
    isBoard: isBoard || undefined,
    isPinned,
    updatedAt,
    inside: parentId ?? undefined,
    icon: icon ?? undefined,
  }
}

export async function requireOwnDoc(reader: Database | Transaction, actor: Actor, docId: string) {
  const found = await requireDocument(reader, docId, actor.id)
  if (found.document.organizationId !== actor.organizationId) throw notFound()
  return found
}

export async function readDoc(reader: Database | Transaction, actor: Actor, docId: string) {
  const { document, project } = await requireOwnDoc(reader, actor, docId)
  if (document.isBoard) {
    const text = listBoardWords(document.content).join('\n\n')
    const names = await nameIssues(
      reader,
      actor,
      listBoardIssues(boardContent.parse(document.content)),
    )
    return { document, project, names, text }
  }
  const linked = listBlocks(document.content, 'issueBlock')
  const ids = linked.map(({ attrs }) => String(attrs?.issueId))
  const names = await nameIssues(reader, actor, ids)
  const named = changeBlocks(document.content, (block) => {
    if (block.type !== 'issueBlock') return block
    const issueId = String(block.attrs?.issueId)
    return { ...block, attrs: { issueId: names.get(issueId) ?? issueId } }
  })
  return { document, project, names, text: writeMarkdown(named) }
}

type Before = { content: JSONContent; names: Map<string, string>; projectId: string | null }

async function buildContent(
  transaction: Transaction,
  actor: Actor,
  text: string,
  { content, names, projectId }: Before,
) {
  const parsed = readMarkdown(text)
  const pictures = listBlocks(content, 'imageBlock')
  const known = new Map([...names].map(([id, name]) => [name, id]))
  for (const { attrs } of listBlocks(content, 'issueBlock')) {
    known.set(String(attrs?.issueId), String(attrs?.issueId))
  }
  for (const { attrs } of listBlocks(parsed, 'issueBlock')) {
    const name = String(attrs?.issueId)
    if (known.has(name)) continue
    const found = await findIssue(transaction, actor, name)
    if (projectId && found.projectId !== projectId) {
      throw refuse(`${name} is not in this project, so write its name without the brackets`)
    }
    known.set(name, found.id)
  }
  const built = changeBlocks(parsed, (block) => {
    if (block.type === 'issueBlock') {
      return { ...block, attrs: { issueId: known.get(String(block.attrs?.issueId)) } }
    }
    if (block.type !== 'imageBlock') return block
    const kept = pictures.find(({ attrs }) => attrs?.imageId === block.attrs?.imageId)
    if (!kept) throw refuse('You can keep or remove pictures, but not add new ones')
    return { ...block, attrs: { ...kept.attrs, caption: block.attrs?.caption } }
  })
  return requireValid(built)
}

type NewDoc = {
  projectId: DocumentPlace['projectId']
  title: string
  kind: DocumentKind
  text: string
  parentId?: string
  icon?: PageIcon
}

export function startDoc(database: Database, actor: Actor, input: NewDoc) {
  const { projectId, title, text, ...looks } = input
  const chosen = projectId ? { projectId } : { organizationId: actor.organizationId }
  return database.transaction(async (transaction) => {
    const { id } = await createDocument(transaction, actor.id, chosen, {
      title,
      isBoard: false,
      ...looks,
    })
    const before = { content: { type: 'doc' }, names: new Map<string, string>(), projectId }
    const content = await buildContent(transaction, actor, text, before)
    const { version } = await saveDocument(transaction, actor.id, id, {
      title,
      content,
      version: 1,
    })
    return { doc: id, version }
  })
}

type DocChange = { version: number; title?: string; text?: string; addToEnd?: string }

export function editDoc(
  database: Database,
  actor: Actor,
  docId: string,
  { version, title, text, addToEnd }: DocChange,
) {
  return database.transaction(async (transaction) => {
    const { document, names, text: current } = await readDoc(transaction, actor, docId)
    const before = { content: document.content, names, projectId: document.projectId }
    const next = `${text ?? current}${addToEnd ? `\n\n${addToEnd}` : ''}`
    const isTextChanged = text !== undefined || addToEnd !== undefined
    if (document.isBoard && isTextChanged) {
      throw refuse('This is a board. Use draw_on_board to change what is on it')
    }
    const kept = document.isBoard
      ? boardContent.parse(document.content)
      : { ...document.content, type: 'doc' as const }
    const content = isTextChanged ? await buildContent(transaction, actor, next, before) : kept
    const saved = await saveDocument(transaction, actor.id, docId, {
      title: title ?? document.title,
      content,
      version,
    })
    return { doc: docId, version: saved.version }
  })
}
