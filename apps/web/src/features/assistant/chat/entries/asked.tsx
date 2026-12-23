import { Icon } from '../../../../shared/ui/icon.tsx'

export function Asked({ text, files }: { text: string; files: string[] }) {
  return (
    <div className="ml-auto flex w-fit max-w-[85%] flex-col items-end gap-1.5 font-normal">
      {files.map((name, index) => (
        <p
          key={`${name}-${index}`}
          className="flex max-w-full items-center gap-1.5 leading-5 text-ink-muted"
        >
          <Icon name="document" />
          <span className="truncate" title={name}>
            {name}
          </span>
        </p>
      ))}
      <p className="max-w-full rounded-2xl bg-selected px-3.5 py-2 text-sm leading-5.5 wrap-anywhere whitespace-pre-wrap">
        {text}
      </p>
    </div>
  )
}
