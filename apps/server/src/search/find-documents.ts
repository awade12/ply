// The database finds docs by their joined-up text, then the first matching line is picked here.
import { listBoardWords, type SearchPlace } from '@tracker/contract'
import { and, type Database, desc, document, eq, isNull, project, sql } from '@tracker/database'
import { z } from 'zod'
import { isDocumentSeen, type Viewer } from '../account/limit/team-limit.ts'
import { hasEveryWord } from './match-words.ts'

const maxFound = { everywhere: 6, notes: 30 }
const maxLineLength = 160
const lettersBefore = 40

const bodyText = sql`(
  select coalesce(string_agg(part #>> '{}', ''), '')
  from jsonb_path_query(${document.content}, 'strict $.**.text') as part
)`

const block = z.object({ text: z.string().optional(), content: z.array(z.unknown()).optional() })

function readLines(value: unknown): string[] {
  const { data } = block.safeParse(value)
  if (!data?.content) return []
  const parts = data.content.map((child) => block.safeParse(child).data?.text)
  if (parts.some((part) => part !== undefined)) return [parts.join('')]
  return data.content.flatMap(readLines)
}

function shortenLine(line: string, words: string[]) {
  const places = words.map((word) => line.toLowerCase().indexOf(word.toLowerCase()))
  const first = Math.min(...places.filter((place) => place >= 0))
  const start = first > maxLineLength - lettersBefore ? first - lettersBefore : 0
  const isCut = line.length > start + maxLineLength
  return `${start > 0 ? '…' : ''}${line.slice(start, start + maxLineLength)}${isCut ? '…' : ''}`
}

function findLine(content: unknown, words: string[]) {
  const countWords = (line: string) =>
    words.filter((word) => line.toLowerCase().includes(word.toLowerCase())).length
  const [best] = [...readLines(content), ...listBoardWords(content)]
    .map((line) => ({ line, count: countWords(line) }))
    .filter(({ count }) => count > 0)
    .sort((one, other) => other.count - one.count)
  return best ? shortenLine(best.line, words) : null
}

export async function findDocuments(
  database: Database,
  { id, organizationId }: Viewer,
  words: string[],
  place: SearchPlace = 'everywhere',
) {
  const allText = sql`concat(${document.title}, ' ', ${bodyText})`
  const found = await database
    .select({
      id: document.id,
      projectId: document.projectId,
      title: document.title,
      kind: document.kind,
      isBoard: document.isBoard,
      icon: document.icon,
      content: document.content,
    })
    .from(document)
    .leftJoin(project, eq(project.id, document.projectId))
    .where(
      and(
        eq(document.organizationId, organizationId),
        isNull(document.deletedAt),
        isNull(project.deletedAt),
        isDocumentSeen(id),
        place === 'notes' ? isNull(document.projectId) : undefined,
        hasEveryWord(allText, words),
      ),
    )
    .orderBy(desc(hasEveryWord(sql`${document.title}`, words)), desc(document.updatedAt))
    .limit(maxFound[place])
  return found.map(({ content, ...rest }) => ({ ...rest, line: findLine(content, words) }))
}
