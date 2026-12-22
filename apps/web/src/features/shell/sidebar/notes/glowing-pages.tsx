// Three sheets of paper on the Notes link. They wait below its edge, fan out when pointed at, and lift out of the top when Notes is open.
import { motion, type Variants } from 'motion/react'
import { gentle } from '../../../../shared/motion/transitions.ts'

type Pose = 'resting' | 'pointed' | 'open'

const glow: Variants = {
  resting: { opacity: 0.6, scale: 0.55 },
  pointed: { opacity: 0.85, scale: 0.85 },
  open: { opacity: 1, scale: 1 },
}

const pinkSheet: Variants = {
  resting: { y: 20, rotate: -10 },
  pointed: { y: 12, rotate: -24 },
  open: { y: -2, rotate: -22 },
}

const yellowSheet: Variants = {
  resting: { y: 18, rotate: 9 },
  pointed: { y: 11, rotate: 22 },
  open: { y: -3, rotate: 20 },
}

const frontSheet: Variants = {
  resting: { y: 24, rotate: -1 },
  pointed: { y: 10, rotate: -2 },
  open: { y: -5, rotate: -2 },
}

const sheet = 'absolute top-0 h-10.5 w-7.5 rounded-[3.5px]'

export function GlowingPages({ pose }: { pose: Pose }) {
  return (
    <motion.span
      aria-hidden="true"
      initial={false}
      animate={pose}
      transition={gentle}
      className="pointer-events-none absolute inset-0 [clip-path:inset(-1rem_0_0_round_0.5rem)]"
    >
      <span className="absolute inset-0 overflow-hidden rounded-lg">
        <motion.span
          variants={glow}
          className="absolute -right-20 -bottom-16 h-32 w-67 bg-radial-[closest-side] from-art-sun/80 via-art-rose/50 to-art-rose/0"
        />
      </span>
      <motion.span
        variants={pinkSheet}
        style={{ originX: 0.4, originY: 1.1 }}
        className={`${sheet} right-10.5 bg-art-rose`}
      />
      <motion.span
        variants={yellowSheet}
        style={{ originX: 0.66, originY: 1.1 }}
        className={`${sheet} right-7.5 bg-art-sun`}
      />
      <motion.span
        variants={frontSheet}
        className={`${sheet} right-9 flex flex-col gap-1.25 bg-art-paper px-1.5 pt-2`}
      >
        <span className="h-0.5 rounded-full bg-art-pencil" />
        <span className="h-0.5 rounded-full bg-art-pencil" />
        <span className="h-0.5 rounded-full bg-art-pencil" />
        <span className="h-0.5 w-2/3 rounded-full bg-art-pencil" />
      </motion.span>
    </motion.span>
  )
}
