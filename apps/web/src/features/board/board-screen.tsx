// The drawing part is big, so it only loads when someone opens a board.
import { useSuspenseQuery } from '@tanstack/react-query'
import { lazy, Suspense } from 'react'
import { documentQuery } from '../document/documents-query.ts'
import type { IssueContext } from '../issue/data/issue-context.ts'

const BoardSpace = lazy(() => import('./space/board-space.tsx'))

export type BoardSlots = { status: Element | null; title: Element | null }

type BoardScreenProps = { documentId: string; context: IssueContext; slots: BoardSlots }

function OpenBoard({ documentId, context, slots }: BoardScreenProps) {
  const { data: board } = useSuspenseQuery(documentQuery(documentId))
  return <BoardSpace board={board} context={context} slots={slots} />
}

export function BoardScreen(props: BoardScreenProps) {
  return (
    <Suspense fallback={<p className="p-5 font-normal text-ink-soft">Opening the board…</p>}>
      <OpenBoard {...props} />
    </Suspense>
  )
}
