import { useId } from 'react'

type SegmentsProps<Value extends string> = {
  label: string
  value: Value
  choices: { value: Value; label: string }[]
  onChange: (value: Value) => void
}

export function Segments<Value extends string>(props: SegmentsProps<Value>) {
  const { label, value, choices, onChange } = props
  const name = useId()
  return (
    <fieldset aria-label={label} className="flex h-7 shrink-0 items-center gap-3.5 px-2">
      {choices.map((choice) => (
        <label
          key={choice.value}
          className="relative flex h-7 cursor-pointer items-center rounded-[4px] text-ink-muted transition-colors hover:text-ink has-checked:text-ink has-focus-visible:outline-2 has-focus-visible:outline-accent"
        >
          <input
            type="radio"
            name={name}
            checked={value === choice.value}
            onChange={() => onChange(choice.value)}
            className="sr-only"
          />
          {choice.label}
        </label>
      ))}
    </fieldset>
  )
}
