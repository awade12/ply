import { type ComponentProps, useId } from 'react'

export function TextField({
  label,
  hint,
  ...props
}: ComponentProps<'input'> & { label: string; hint?: string }) {
  const id = useId()
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-ink-soft">
        {label}
      </label>
      <input
        id={id}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className="h-11 w-full rounded-[9px] border border-line-strong bg-raised px-3.5 text-sm font-normal text-ink outline-none transition-colors pointer-coarse:text-base placeholder:text-ink-muted focus:border-accent"
        {...props}
      />
      {hint && (
        <p id={`${id}-hint`} className="font-normal text-ink-muted">
          {hint}
        </p>
      )}
    </div>
  )
}
