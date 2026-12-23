import { useMutation } from '@tanstack/react-query'
import { type ArrangeDocumentInput, isImageType, maxImageBytes, pageIcons } from '@tracker/contract'
import { type ReactNode, useRef } from 'react'
import { Icon } from '../../../shared/ui/icon.tsx'
import { PopoverWindow } from '../../../shared/window/popover-window.tsx'
import { uploadImage } from '../../document/documents-query.ts'
import type { Page } from '../data/page-tree.ts'
import { IconLight } from './page-light.tsx'
import { IconArt } from './page-mark.tsx'

type LookPickerProps = {
  page: Page
  onChange: (look: Pick<ArrangeDocumentInput, 'icon' | 'hasCover' | 'coverImageId'>) => void
}

export function LookPicker({ page, onChange }: LookPickerProps) {
  const { icon, hasCover, coverImageId } = page
  const firstField = useRef<HTMLButtonElement>(null)
  const file = useRef<HTMLInputElement>(null)
  const upload = useMutation({
    mutationFn: (picture: File) => {
      if (!isImageType(picture.type)) throw new Error('Use a PNG, JPEG, GIF, WebP or AVIF image')
      if (picture.size > maxImageBytes) throw new Error('Images can be up to 10 MB')
      return uploadImage(page.id, picture)
    },
    onSuccess: ({ id }) => onChange({ coverImageId: id, hasCover: true }),
  })

  return (
    <PopoverWindow
      label="Icon and cover"
      firstField={firstField}
      className="w-92 rounded-2xl! p-4!"
      trigger={
        icon ? (
          <button
            type="button"
            aria-label="Change icon and cover"
            title="Change icon and cover"
            className="-ml-2 block rounded-2xl p-1 transition-colors hover:bg-ink/10 data-popup-open:bg-ink/10"
          >
            <IconArt icon={icon} className="size-16 @max-xl:size-12" />
          </button>
        ) : (
          <button
            type="button"
            className="-ml-2 flex h-8 items-center gap-2 rounded-lg px-2 font-normal text-ink-muted transition-colors hover:bg-ink/10 hover:text-ink"
          >
            <Icon name="image" />
            Add an icon
          </button>
        )
      }
    >
      {() => (
        <>
          <div className="flex items-center justify-between pb-2 font-normal text-ink-soft">
            Icon
            {icon && (
              <button
                type="button"
                onClick={() => onChange({ icon: null })}
                className="text-ink-muted transition-colors hover:text-ink"
              >
                Remove
              </button>
            )}
          </div>
          <div className="grid grid-cols-8 max-sm:grid-cols-6">
            {pageIcons.map((each) => (
              <button
                key={each}
                ref={each === (icon ?? pageIcons[0]) ? firstField : undefined}
                type="button"
                aria-label={each}
                aria-pressed={each === icon}
                onClick={() => onChange({ icon: each })}
                className="grid aspect-square place-items-center rounded-[9px] transition-colors hover:bg-ink/8 aria-pressed:bg-ink/14"
              >
                <IconArt icon={each} className="size-6.5" />
              </button>
            ))}
          </div>
          <p className="pt-4 pb-3 font-normal text-ink-soft">Cover</p>
          <div className="grid grid-cols-3 gap-3">
            <CoverChoice
              label="From the icon"
              isOn={hasCover && !coverImageId}
              onChoose={() => onChange({ hasCover: true, coverImageId: null })}
            >
              {icon && <IconLight icon={icon} className="size-full scale-125 blur-[10px]" />}
            </CoverChoice>
            <CoverChoice
              label={upload.isPending ? 'Adding…' : 'Your picture'}
              isOn={hasCover && coverImageId !== null}
              onChoose={() => file.current?.click()}
            >
              {coverImageId ? (
                <img
                  src={`/api/images/${coverImageId}`}
                  alt=""
                  className="size-full object-cover"
                />
              ) : (
                <Icon name="image" className="size-5" />
              )}
            </CoverChoice>
            <CoverChoice
              label="None"
              isOn={!hasCover}
              onChoose={() => onChange({ hasCover: false })}
            >
              <Icon name="close" className="size-5" />
            </CoverChoice>
          </div>
          <input
            ref={file}
            type="file"
            accept="image/*"
            aria-label="Choose a cover picture"
            className="hidden"
            onChange={({ target }) => {
              const picture = target.files?.[0]
              if (picture) upload.mutate(picture)
              target.value = ''
            }}
          />
          {upload.error && (
            <p role="alert" className="pt-3 text-danger">
              {upload.error.message}
            </p>
          )}
        </>
      )}
    </PopoverWindow>
  )
}

type CoverChoiceProps = {
  label: string
  isOn: boolean
  onChoose: () => void
  children: ReactNode
}

function CoverChoice({ label, isOn, onChoose, children }: CoverChoiceProps) {
  return (
    <button
      type="button"
      aria-pressed={isOn}
      onClick={onChoose}
      className={`flex flex-col gap-2 text-left font-normal ${isOn ? 'text-ink' : 'text-ink-soft'}`}
    >
      <span
        className={`grid h-14 w-full place-items-center overflow-hidden rounded-[9px] bg-chip transition-shadow ${isOn ? 'ring-2 ring-ink ring-offset-2 ring-offset-popup' : 'hover:bg-line-strong'}`}
      >
        {children}
      </span>
      {label}
    </button>
  )
}
