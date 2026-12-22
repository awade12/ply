import { motion, useReducedMotion } from 'motion/react'
import type { ReactNode } from 'react'
import { unfold } from './transitions.ts'

const folded = { height: 0, opacity: 0 }

export function UnfoldItem({ children }: { children: ReactNode }) {
  const isStill = useReducedMotion()
  return (
    <motion.li
      initial={folded}
      animate={{ height: 'auto', opacity: 1 }}
      exit={folded}
      transition={isStill ? { duration: 0 } : unfold}
      className="overflow-clip [overflow-clip-margin:4px]"
    >
      {children}
    </motion.li>
  )
}
