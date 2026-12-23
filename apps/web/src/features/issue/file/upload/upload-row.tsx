import { motion } from 'motion/react'
import { gentle } from '../../../../shared/motion/transitions.ts'
import { UnfoldItem } from '../../../../shared/motion/unfold-item.tsx'
import { Button } from '../../../../shared/ui/button.tsx'
import { Icon } from '../../../../shared/ui/icon.tsx'
import type { Upload } from './use-uploads.ts'

export function UploadRow({ upload, onDrop }: { upload: Upload; onDrop: () => void }) {
  const { name, share, problem } = upload
  const percent = Math.round(share * 100)
  return (
    <UnfoldItem>
      <div className="relative flex h-11 items-center gap-2.5 overflow-hidden rounded-[7px] px-3">
        {!problem && (
          <motion.span
            role="progressbar"
            aria-label={`Adding ${name}`}
            aria-valuenow={percent}
            initial={{ scaleX: 0 }}
            animate={{ scaleX: share }}
            transition={gentle}
            className="absolute inset-0 -z-10 origin-left bg-selected"
          />
        )}
        <span className="grid size-4 shrink-0 place-items-center text-ink-muted">
          <Icon name="document" />
        </span>
        <span className="min-w-0 truncate text-ink-soft">{name}</span>
        {problem ? (
          <span role="alert" className="min-w-0 flex-1 truncate font-normal text-danger">
            {problem}
          </span>
        ) : (
          <span className="flex-1 font-normal text-ink-muted tabular-nums">{percent}%</span>
        )}
        <Button
          look="bare"
          size="icon"
          aria-label={problem ? `Dismiss ${name}` : `Stop adding ${name}`}
          title={problem ? 'Dismiss' : 'Stop'}
          onClick={onDrop}
        >
          <Icon name="close" />
        </Button>
      </div>
    </UnfoldItem>
  )
}
