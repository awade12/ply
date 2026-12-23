import { AnimatePresence, motion } from 'motion/react'
import { quick } from '../../../../shared/motion/transitions.ts'
import { Icon } from '../../../../shared/ui/icon.tsx'
import type { Files } from './use-files.ts'

const away = { opacity: 0, height: 0 }

export function FileList({ files, onRemoved }: { files: Files; onRemoved: () => void }) {
  return (
    <>
      <ul aria-label="Files to send">
        <AnimatePresence initial={false}>
          {files.files.map(({ id, name, preview }) => (
            <motion.li
              key={id}
              initial={away}
              animate={{ opacity: 1, height: 'auto' }}
              exit={away}
              transition={quick}
              className="overflow-hidden"
            >
              <span className="flex h-9 items-center gap-2.5 pl-1 font-normal">
                <span className="grid size-7 shrink-0 place-items-center text-ink-muted">
                  {preview ? (
                    <img src={preview} alt="" className="size-7 rounded-md object-cover" />
                  ) : (
                    <Icon name="document" />
                  )}
                </span>
                <span className="min-w-0 flex-1 truncate" title={name}>
                  {name}
                </span>
                <button
                  type="button"
                  aria-label={`Remove ${name}`}
                  title="Remove"
                  onClick={() => {
                    files.remove(id)
                    onRemoved()
                  }}
                  className="grid size-7 shrink-0 place-items-center rounded-md text-ink-muted transition-colors hover:text-ink"
                >
                  <Icon name="close" />
                </button>
              </span>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      {files.problem && (
        <p role="alert" className="px-1 pb-2 leading-5 font-normal text-danger">
          {files.problem}
        </p>
      )}
    </>
  )
}
