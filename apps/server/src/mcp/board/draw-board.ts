// Drawing takes a turn like it does for people, and gives it back right after unless the person was already drawing.
import { type BoardContent, boardContent } from '@tracker/contract'
import type { Database, Transaction } from '@tracker/database'
import { passTurn, readTurn } from '../../document/board/turn.ts'
import { createDocument } from '../../document/change-document.ts'
import { saveDocument } from '../../document/save-document.ts'
import type { Actor } from '../actor.ts'
import { requireOwnDoc } from '../docs/write-doc.ts'
import { refuse } from '../place/find-by-name.ts'
import { addThings, type NewThing } from './draw/add-things.ts'
import { changeThing, removeThing, type ThingChange } from './draw/change-things.ts'
import { shape } from './shape.ts'

type Drawing = { add?: NewThing[]; change?: ThingChange[]; remove?: string[] }

function draw({ elements }: BoardContent, { add = [], change = [], remove = [] }: Drawing) {
  const shapes = new Map(elements.map((element) => [element.id, shape.parse(element)]))
  for (const id of new Set(remove)) if (shapes.has(id)) removeThing(shapes, id)
  for (const one of change) changeThing(shapes, one)
  const added = addThings(shapes, add)
  const content = boardContent.safeParse({ type: 'board', elements: [...shapes.values()] })
  if (!content.success) throw refuse('This board is too full')
  return { added, content: content.data }
}

export function drawOnBoard(
  database: Database | Transaction,
  actor: Actor,
  docId: string,
  { version, ...drawing }: Drawing & { version: number },
) {
  return database.transaction(async (transaction) => {
    const { document: found } = await requireOwnDoc(transaction, actor, docId)
    if (!found.isBoard) throw refuse('This is a page, not a board. Use update_doc')
    const { added, content } = draw(boardContent.parse(found.content), drawing)
    const turn = await readTurn(transaction, docId)
    const { title } = found
    const saved = await saveDocument(
      transaction,
      actor.id,
      docId,
      { title, content, version },
      { isSeparate: true },
    )
    if (turn?.holderId !== actor.id) await passTurn(transaction, found, actor.id)
    return { doc: docId, version: saved.version, added }
  })
}

type NewBoard = { title: string; parentId?: string; add: NewThing[] }

export function startBoard(database: Database, actor: Actor, { title, parentId, add }: NewBoard) {
  return database.transaction(async (transaction) => {
    const { organizationId } = actor
    const input = { title, parentId, kind: 'note' as const, isBoard: true }
    const { id } = await createDocument(transaction, actor.id, { organizationId }, input)
    return drawOnBoard(transaction, actor, id, { version: 1, add })
  })
}
