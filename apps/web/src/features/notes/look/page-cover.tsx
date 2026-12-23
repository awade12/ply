// The cover sits behind the top bar and the title, and dims as the words scroll over it.
import {
  AnimatePresence,
  type MotionValue,
  motion,
  useReducedMotion,
  useTransform,
} from 'motion/react'
import type { DocumentSummary } from '../../document/documents-query.ts'
import { PageLight, readLightKey } from './page-light.tsx'

type PageCoverProps = { page?: DocumentSummary; scrolled: MotionValue<number> }

export function PageCover({ page, scrolled }: PageCoverProps) {
  const fade = { duration: useReducedMotion() ? 0 : 0.45 }
  const dimmed = useTransform(scrolled, [0, 260], [1, 0.25])
  const light = page && readLightKey(page)
  return (
    <motion.div
      aria-hidden="true"
      style={{ opacity: dimmed }}
      className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-85 overflow-hidden mask-b-from-10% mask-no-repeat"
    >
      <AnimatePresence initial={false}>
        {page && light && (
          <motion.div
            key={light}
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.6 }}
            exit={{ opacity: 0 }}
            transition={fade}
            className="absolute inset-0"
          >
            <PageLight
              page={page}
              className={
                page.coverImageId
                  ? 'size-full'
                  : 'absolute -top-1/2 -left-[10%] h-[220%] w-[120%] max-w-none blur-[60px]'
              }
            />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
