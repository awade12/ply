import { type HTMLMotionProps, motion } from 'motion/react'

const looks = {
  main: 'bg-accent text-accent-ink font-semibold hover:brightness-105',
  quiet: 'bg-popup text-ink border border-line-strong hover:bg-chip',
  bare: 'text-ink-soft hover:bg-selected hover:text-ink',
}

const sizes = {
  large: 'h-11 px-5 rounded-[9px] text-sm',
  small: 'h-8 px-3 rounded-[7px]',
  icon: 'size-7 shrink-0 rounded-[7px]',
}

type ButtonProps = HTMLMotionProps<'button'> & {
  look?: keyof typeof looks
  size?: keyof typeof sizes
}

export function Button({ look = 'quiet', size = 'small', className = '', ...props }: ButtonProps) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.97 }}
      className={`inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors ${looks[look]} ${sizes[size]} ${className}`}
      {...props}
    />
  )
}
