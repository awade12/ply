import { AnimatePresence } from 'motion/react'
import { useRef, useState } from 'react'
import { Icon } from '../../../shared/ui/icon.tsx'
import type { IssueFile } from './file-queries.ts'
import { FileRow } from './file-row.tsx'
import { FileViewer } from './file-viewer.tsx'
import { UploadRow } from './upload/upload-row.tsx'
import type { Uploads } from './upload/use-uploads.ts'

type FileSectionProps = {
  files: IssueFile[]
  uploads: Uploads
  isOver: boolean
  onRemoved: (fileId: string) => void
}

export function FileSection({ files, uploads, isOver, onRemoved }: FileSectionProps) {
  const [openId, setOpenId] = useState<string>()
  const input = useRef<HTMLInputElement>(null)
  const hasRows = files.length + uploads.list.length > 0
  if (!hasRows && !uploads.isReady) return null

  return (
    <section aria-label="Files" className="mt-5">
      {hasRows && <h2 className="mb-1.5 text-[15px] leading-6 font-semibold">Files</h2>}
      <ul className="isolate -mx-3">
        <AnimatePresence initial={false}>
          {files.map((file) => (
            <FileRow
              key={file.id}
              file={file}
              onOpen={() => setOpenId(file.id)}
              onRemoved={onRemoved}
            />
          ))}
          {uploads.list.map((upload) => (
            <UploadRow key={upload.id} upload={upload} onDrop={() => uploads.drop(upload.id)} />
          ))}
        </AnimatePresence>
      </ul>
      {uploads.isReady && (
        <>
          <input
            ref={input}
            type="file"
            multiple
            hidden
            aria-label="Files to add"
            onChange={({ currentTarget }) => {
              uploads.add([...(currentTarget.files ?? [])])
              currentTarget.value = ''
            }}
          />
          <button
            type="button"
            onClick={() => input.current?.click()}
            className={`-mx-3 flex h-9 items-center gap-2.5 rounded-[7px] px-3 transition-colors hover:bg-selected hover:text-ink ${isOver ? 'bg-selected text-ink' : 'text-ink-muted'}`}
          >
            <Icon name="attach" />
            {isOver ? 'Drop to add' : 'Add files'}
          </button>
        </>
      )}
      <FileViewer
        file={files.find(({ id }) => id === openId)}
        onClose={() => setOpenId(undefined)}
      />
    </section>
  )
}
