import { Dialog } from '@base-ui/react/dialog'
import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { gentle } from '../../../shared/motion/transitions.ts'
import { Button } from '../../../shared/ui/button.tsx'
import { Icon } from '../../../shared/ui/icon.tsx'
import { findAddress, findDownload, findKind, type IssueFile } from './file-queries.ts'

const fits = 'max-h-[calc(100dvh-7rem)] max-w-full rounded-[10px]'

function ShownFile({ file }: { file: IssueFile }) {
  const [isBroken, setIsBroken] = useState(false)
  const address = findAddress(file.id)
  const fail = () => setIsBroken(true)
  if (isBroken)
    return <p className="text-ink-soft">This can’t be shown here. Download it instead.</p>
  if (findKind(file.type) === 'picture') {
    return <img src={address} alt={file.name} onError={fail} className={fits} />
  }
  return (
    <video src={address} aria-label={file.name} controls autoPlay onError={fail} className={fits}>
      <track kind="captions" />
    </video>
  )
}

export function FileViewer({ file, onClose }: { file?: IssueFile; onClose: () => void }) {
  return (
    <Dialog.Root open={Boolean(file)} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <AnimatePresence>
        {file && (
          <Dialog.Portal keepMounted>
            <Dialog.Backdrop
              render={
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                />
              }
              className="fixed inset-0 z-30 bg-black/85"
            />
            <Dialog.Popup
              render={
                <motion.div
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={gentle}
                />
              }
              className="pointer-events-none fixed inset-0 z-30 flex flex-col px-4 pb-6 outline-none"
            >
              <div className="pointer-events-auto flex h-14 shrink-0 items-center gap-1">
                <Dialog.Title className="flex-1 truncate">{file.name}</Dialog.Title>
                <a
                  href={findDownload(file.id)}
                  aria-label="Download"
                  title="Download"
                  className="grid size-7 place-items-center rounded-[7px] text-ink-soft transition-colors hover:text-ink"
                >
                  <Icon name="download" />
                </a>
                <Dialog.Close render={<Button look="bare" size="icon" aria-label="Close" />}>
                  <Icon name="close" />
                </Dialog.Close>
              </div>
              <div className="grid min-h-0 flex-1 place-items-center [&>*]:pointer-events-auto">
                <ShownFile key={file.id} file={file} />
              </div>
            </Dialog.Popup>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  )
}
