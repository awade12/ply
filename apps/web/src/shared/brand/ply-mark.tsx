// The two halves can trade places, like people taking turns. They keep doing it while something is being worked on.
import { motion, type Transition, useReducedMotion } from 'motion/react'
import { gentle } from '../motion/transitions.ts'

type PlyMarkProps = { className?: string; isSwapped?: boolean; isWorking?: boolean }

const distance = 10

const takingTurns: Transition = {
  duration: 1.8,
  times: [0, 0.3, 0.5, 0.8, 1],
  ease: 'easeInOut',
  repeat: Number.POSITIVE_INFINITY,
}

export function PlyMark({ className = 'h-7', isSwapped = false, isWorking = false }: PlyMarkProps) {
  const isStill = useReducedMotion()
  const isMoving = isWorking && !isStill

  function move(far: number) {
    if (isMoving) return { y: [0, far, far, 0, 0] }
    return { y: isSwapped ? far : 0 }
  }

  const transition = isMoving ? takingTurns : gentle
  return (
    <svg viewBox="11 7 42 50" aria-hidden="true" className={className}>
      <motion.path
        d="M30.5 8a19 19 0 0 0 0 38z"
        animate={move(distance)}
        transition={transition}
        className="fill-ink"
      />
      <motion.path
        d="M33.5 18a19 19 0 0 1 0 38z"
        animate={move(-distance)}
        transition={transition}
        className="fill-accent"
      />
    </svg>
  )
}
