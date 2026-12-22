import { motion, useReducedMotion } from 'motion/react'
import type { ReactNode } from 'react'
import { unfold } from './transitions.ts'

type FoldProps = { id: string; isOpen: boolean; children: ReactNode }

export function Fold({ id, isOpen, children }: FoldProps) {
  const isStill = useReducedMotion()
  return (
    <motion.div
      id={id}
      inert={!isOpen}
      initial={false}
      animate={isOpen ? { height: 'auto', opacity: 1 } : { height: 0, opacity: 0 }}
      transition={isStill ? { duration: 0 } : unfold}
      className="overflow-clip [overflow-clip-margin:8px]"
    >
      {children}
    </motion.div>
  )
}
