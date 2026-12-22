// A press only becomes a drag once it moves, so links still open.
// On touch screens it has to be held first, because moving a finger scrolls.
// A drop keeps the order on screen. Working it out again on release could move the item once more.
import { PointerActivationConstraints } from '@dnd-kit/dom'
import { move } from '@dnd-kit/helpers'
import { DragDropProvider, type DragEndEvent, PointerSensor } from '@dnd-kit/react'
import { useSortable } from '@dnd-kit/react/sortable'
import { type ReactNode, useRef, useState } from 'react'

const settle = { duration: 220, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1)' }

const sensors = [
  PointerSensor.configure({
    preventActivation: () => false,
    activationConstraints: ({ pointerType }) =>
      pointerType === 'touch'
        ? [new PointerActivationConstraints.Delay({ value: 250, tolerance: 6 })]
        : [new PointerActivationConstraints.Distance({ value: 5 })],
  }),
]

type SortListProps<Item> = {
  items: Item[]
  className?: string
  onPlace: (ids: string[]) => void
  children: (item: Item) => ReactNode
}

export function SortList<Item extends { id: string }>(props: SortListProps<Item>) {
  const { items, className, onPlace, children } = props
  const saved = items.map(({ id }) => id)
  const latest = useRef(saved)
  const [held, setHeld] = useState<string[]>()
  const order = held ?? saved

  function hold(ids: string[]) {
    latest.current = ids
    setHeld(ids)
  }

  function drop(event: DragEndEvent) {
    const ids = event.canceled ? saved : latest.current
    setHeld(undefined)
    if (ids.join() !== saved.join()) onPlace(ids)
  }

  return (
    <DragDropProvider
      sensors={sensors}
      onDragStart={() => hold(saved)}
      onDragOver={(event) => hold(move(latest.current, event))}
      onDragEnd={drop}
    >
      <ul className={className}>
        {order.flatMap((id, index) => {
          const item = items.find((each) => each.id === id)
          return item ? (
            <SortItem key={id} id={id} index={index}>
              {children(item)}
            </SortItem>
          ) : (
            []
          )
        })}
      </ul>
    </DragDropProvider>
  )
}

function SortItem({ id, index, children }: { id: string; index: number; children: ReactNode }) {
  const { ref, isDragging } = useSortable({ id, index, transition: settle })
  return (
    <li
      ref={ref}
      className={`rounded-lg ${isDragging ? 'bg-chip shadow-2xl shadow-black/60' : ''}`}
    >
      {children}
    </li>
  )
}
