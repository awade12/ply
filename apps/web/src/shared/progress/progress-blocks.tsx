import { type Progress, splitProgress } from '@tracker/client'
import { motion } from 'motion/react'

export function ProgressBlocks(progress: Progress) {
  const { parts, blocks } = splitProgress(progress)
  return (
    <div>
      <div aria-hidden="true" className="flex h-2 gap-[3px]">
        {blocks.length === 0 && <span className="flex-1 rounded-[2px] bg-chip" />}
        {blocks.map(({ key, color }, index) => (
          <motion.span
            key={key}
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ delay: index * 0.012 }}
            className={`flex-1 origin-left rounded-[2px] ${color}`}
          />
        ))}
      </div>
      <p className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1 font-normal text-ink-soft">
        {parts.map(({ name, count, color }) => (
          <span key={name} className="flex items-center gap-2">
            <span className={`size-2 rounded-[2px] ${color}`} />
            {count} {name}
          </span>
        ))}
      </p>
    </div>
  )
}
