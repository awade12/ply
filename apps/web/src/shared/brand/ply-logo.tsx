// The lime half is "your move". It slides past the other half when the logo first shows.
import { motion } from 'motion/react'
import { gentle } from '../motion/transitions.ts'

export function PlyLogo() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex items-center gap-2.5"
    >
      <svg viewBox="11 7 42 50" aria-hidden="true" className="h-9">
        <path d="M30.5 8a19 19 0 0 0 0 38z" className="fill-ink" />
        <motion.path
          d="M33.5 18a19 19 0 0 1 0 38z"
          initial={{ y: -10 }}
          animate={{ y: 0 }}
          transition={{ ...gentle, delay: 0.25 }}
          className="fill-accent"
        />
      </svg>
      <span className="text-[26px] leading-8 font-semibold tracking-tight">Ply</span>
    </motion.div>
  )
}
