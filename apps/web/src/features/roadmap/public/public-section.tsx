import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import { rise } from '../../../shared/motion/transitions.ts'

type PublicSectionProps<Item> = {
  title: string
  items: Item[]
  isClose?: boolean
  children: (item: Item) => ReactNode
}

export function PublicSection<Item extends { title: string }>(props: PublicSectionProps<Item>) {
  const { title, items, isClose = false, children } = props
  if (items.length === 0) return null
  return (
    <motion.section
      variants={rise}
      aria-label={title}
      className="grid grid-cols-1 gap-x-10 gap-y-5 md:grid-cols-[220px_minmax(0,1fr)]"
    >
      <h2 className="font-display text-xl leading-7 font-semibold tracking-tight text-ink-soft">
        {title}
      </h2>
      <ul className={`flex flex-col wrap-anywhere ${isClose ? 'gap-4' : 'gap-8'}`}>
        {items.map((item, index) => (
          <li key={`${index}-${item.title}`}>{children(item)}</li>
        ))}
      </ul>
    </motion.section>
  )
}
