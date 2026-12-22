// The blurred colors behind each picture are drawn like a team's avatar, only much bigger.
import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import { gentle } from '../../shared/motion/transitions.ts'

const backdrops = {
  sunset: [
    ['fill-art-rose', 'M0 0H40V40H0Z'],
    ['fill-art-orange', 'M0 40A20 20 0 0 1 40 40Z'],
    ['fill-art-plum', 'M20 0H40V20A20 20 0 0 1 20 0Z'],
  ],
  dusk: [
    ['fill-art-violet', 'M0 0H40V40H0Z'],
    ['fill-art-pink', 'M20 0A20 20 0 0 1 20 40Z'],
    ['fill-art-navy', 'M0 24Q20 10 40 28V40H0Z'],
  ],
  harbour: [
    ['fill-art-sea', 'M0 0H40V40H0Z'],
    ['fill-art-aqua', 'M0 0L26 14L0 30Z'],
    ['fill-art-green', 'M14 40A20 20 0 0 1 40 14V40Z'],
  ],
  ocean: [
    ['fill-art-blue', 'M0 0H40V40H0Z'],
    ['fill-art-aqua', 'M20 0A20 20 0 0 1 20 40Z'],
    ['fill-art-navy', 'M0 24Q20 14 40 30V40H0Z'],
  ],
  forest: [
    ['fill-art-green', 'M0 0H40V40H0Z'],
    ['fill-art-blue', 'M20 0A20 20 0 0 1 20 40Z'],
    ['fill-art-sea', 'M0 24Q20 14 40 30V40H0Z'],
  ],
  meadow: [
    ['fill-art-green', 'M0 0H40V40H0Z'],
    ['fill-art-sea', 'M0 20Q10 12 20 20T40 20V40H0Z'],
    ['fill-art-lime', 'M24 0H40V12Z'],
  ],
  ember: [
    ['fill-art-orange', 'M0 0H40V40H0Z'],
    ['fill-art-brick', 'M0 14L14 0H30L0 30Z'],
    ['fill-art-sand', 'M10 40L40 10V26L26 40Z'],
  ],
  night: [
    ['fill-art-navy', 'M0 0H40V40H0Z'],
    ['fill-art-violet', 'M0 20Q10 6 20 20T40 20V40H0Z'],
    ['fill-art-aqua', 'M28 0H40V10Z'],
  ],
  bloom: [
    ['fill-art-rose', 'M0 0H40V40H0Z'],
    ['fill-art-plum', 'M0 0L26 14L0 30Z'],
    ['fill-art-orange', 'M14 40A20 20 0 0 1 40 14V40Z'],
  ],
} as const

type StageProps = {
  colors: keyof typeof backdrops
  label?: string
  className?: string
  children: ReactNode
}

export function Stage({ colors, label, className = '', children }: StageProps) {
  return (
    <figure
      aria-label={label}
      className={`relative isolate overflow-clip rounded-[20px] sm:rounded-3xl ${className}`}
    >
      <svg
        viewBox="0 0 40 40"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="absolute -inset-[12%] -z-10 size-[124%] opacity-50 blur-[80px]"
      >
        {backdrops[colors].map(([fill, path]) => (
          <path key={path} d={path} className={fill} />
        ))}
      </svg>
      {label ? (
        <motion.div
          aria-hidden="true"
          inert
          initial={{ y: 28 }}
          whileInView={{ y: 0 }}
          viewport={{ once: true, amount: 0.1 }}
          transition={gentle}
          className="flex h-full w-full justify-center select-none"
        >
          {children}
        </motion.div>
      ) : (
        children
      )}
    </figure>
  )
}
