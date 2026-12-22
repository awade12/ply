import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import { cascade, rise } from '../../../shared/motion/transitions.ts'
import { Button } from '../../../shared/ui/button.tsx'

type EmptyListProps = { onCreate: () => void; children?: ReactNode }

export function EmptyList({ onCreate, children }: EmptyListProps) {
  return (
    <motion.div
      variants={cascade}
      initial="hidden"
      animate="shown"
      className="mx-auto flex max-w-sm flex-col items-start px-5 pt-[22vh]"
    >
      <motion.h1 variants={rise} className="text-xl font-semibold tracking-tight">
        No issues yet
      </motion.h1>
      <motion.p variants={rise} className="mt-1.5 text-[15px] leading-6 font-normal text-ink-soft">
        Write down the first thing to do and choose who has the first move.
      </motion.p>
      <motion.div variants={rise} className="mt-5 flex items-center gap-2">
        <Button look="main" onClick={onCreate}>
          New issue
        </Button>
        {children}
      </motion.div>
    </motion.div>
  )
}
