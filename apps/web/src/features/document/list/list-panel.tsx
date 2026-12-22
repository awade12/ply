import { motion, useReducedMotion } from 'motion/react'
import type { ReactNode } from 'react'
import { gentle } from '../../../shared/motion/transitions.ts'

const openWidth = 268

type ListPanelProps = { isOpen: boolean; className: string; children: ReactNode }

export function ListPanel({ isOpen, className, children }: ListPanelProps) {
  const isStill = useReducedMotion()
  return (
    <motion.aside
      id="docs-list"
      aria-label="Docs"
      initial={false}
      animate={{ width: isOpen ? openWidth : 0 }}
      transition={isStill ? { duration: 0 } : gentle}
      className={`shrink-0 overflow-hidden transition-[opacity,visibility] duration-200 @max-xl:w-full! ${isOpen ? '' : '@xl:invisible @xl:opacity-0'} ${className}`}
    >
      <div className="h-full w-67 scroll-fade overflow-y-auto p-2.5 pt-4 @max-xl:w-full">
        {children}
      </div>
    </motion.aside>
  )
}
