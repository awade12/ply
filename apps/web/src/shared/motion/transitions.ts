import type { Transition, Variants } from 'motion/react'

export const quick: Transition = { type: 'spring', stiffness: 520, damping: 42, mass: 0.8 }
export const gentle: Transition = { type: 'spring', stiffness: 260, damping: 30 }

export const unfold: Transition = { type: 'spring', bounce: 0, visualDuration: 0.34 }

export const cascade: Variants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.05, delayChildren: 0.04 } },
}

export const slideIn: Variants = {
  hidden: { opacity: 0, x: 28 },
  shown: { opacity: 1, x: 0, transition: gentle },
}

export const rise: Variants = {
  hidden: { opacity: 0, y: 10, filter: 'blur(4px)' },
  shown: { opacity: 1, y: 0, filter: 'blur(0px)', transition: gentle },
}

export const glide = { type: 'spring', visualDuration: 0.2, bounce: 0.08 } as const
