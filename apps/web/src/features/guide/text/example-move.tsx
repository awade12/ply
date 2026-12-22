import { motion } from 'motion/react'
import { gentle } from '../../../shared/motion/transitions.ts'

export function ExampleMove() {
  return (
    <figure className="relative mt-6 flex justify-center overflow-clip rounded-[20px] px-4 py-10 sm:py-14">
      <svg
        viewBox="0 0 40 40"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="absolute -inset-1/4 size-[150%] opacity-50 blur-3xl"
      >
        <path d="M0 0H40V40H0Z" className="fill-art-violet" />
        <path d="M20 0A20 20 0 0 1 20 40Z" className="fill-art-orange" />
        <path d="M0 24Q20 14 40 30V40H0Z" className="fill-art-plum" />
      </svg>
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={gentle}
        className="relative w-full max-w-[600px] rounded-[18px] bg-panel p-5 sm:p-6"
      >
        <p className="text-base leading-6 font-semibold">Hold a deposit before the ride starts</p>
        <p className="mt-1 text-[15px] leading-6 font-normal text-ink-soft">
          Theo passed this to you: “Can you check the amount?”
        </p>
        <p className="mt-4 flex h-11 items-center rounded-[11px] bg-accent px-4 text-[15px] font-semibold text-accent-ink">
          It’s your move
        </p>
      </motion.div>
    </figure>
  )
}
