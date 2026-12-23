import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { MouseEvent } from 'react'
import { formatSize } from '../../../shared/file/format-size.ts'
import { UnfoldItem } from '../../../shared/motion/unfold-item.tsx'
import { Button } from '../../../shared/ui/button.tsx'
import { Icon } from '../../../shared/ui/icon.tsx'
import { findAddress, findDownload, findKind, type IssueFile, removeFile } from './file-queries.ts'

const largestThumbnail = 8 * 1024 * 1024

type FileRowProps = {
  file: IssueFile
  onOpen: () => void
  onRemoved: (fileId: string) => void
}

export function FileRow({ file, onOpen, onRemoved }: FileRowProps) {
  const { id, name, type, size } = file
  const queryClient = useQueryClient()
  const kind = findKind(type)
  const remove = useMutation({
    mutationFn: () => removeFile(id),
    onSuccess: async () => {
      onRemoved(id)
      await queryClient.invalidateQueries({ queryKey: ['issue'] })
    },
  })

  function open(event: MouseEvent) {
    if (!['picture', 'video'].includes(kind) || event.metaKey || event.ctrlKey) return
    event.preventDefault()
    onOpen()
  }

  return (
    <UnfoldItem>
      <div className="group/file flex h-11 items-center rounded-[7px] pr-2 transition-colors hover:bg-selected">
        <a
          href={kind === 'other' ? findDownload(id) : findAddress(id)}
          target={kind === 'other' ? undefined : '_blank'}
          rel="noreferrer"
          onClick={open}
          className="flex h-full min-w-0 flex-1 items-center gap-2.5 rounded-[7px] pl-3"
        >
          <span className="grid size-4 shrink-0 place-items-center text-ink-muted">
            {kind === 'picture' && size < largestThumbnail ? (
              <img
                src={findAddress(id)}
                alt=""
                className="-m-1 size-6 max-w-none rounded-[5px] object-cover"
              />
            ) : (
              <Icon name={kind === 'picture' ? 'image' : kind === 'video' ? 'play' : 'document'} />
            )}
          </span>
          <span className="truncate" title={name}>
            {name}
          </span>
          <span className="shrink-0 font-normal text-ink-muted">{formatSize(size)}</span>
          {remove.error && (
            <span role="alert" className="truncate font-normal text-danger">
              {remove.error.message}
            </span>
          )}
        </a>
        <span className="flex shrink-0 opacity-0 transition-opacity group-focus-within/file:opacity-100 group-hover/file:opacity-100 pointer-coarse:opacity-100">
          <a
            href={findDownload(id)}
            aria-label={`Download ${name}`}
            title="Download"
            className="grid size-7 place-items-center rounded-[7px] text-ink-soft transition-colors hover:text-ink"
          >
            <Icon name="download" />
          </a>
          <Button
            look="bare"
            size="icon"
            aria-label={`Remove ${name}`}
            title="Remove"
            disabled={remove.isPending}
            onClick={() => remove.mutate()}
          >
            <Icon name="trash" />
          </Button>
        </span>
      </div>
    </UnfoldItem>
  )
}
