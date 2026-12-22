import { motion } from 'motion/react'

const choices = [
  { label: '3 days', days: 3 },
  { label: '5 days', days: 5 },
  { label: '7 days', days: 7 },
  { label: 'Never', days: null },
]

type StuckPickerProps = { value: number | null; onChange: (days: number | null) => void }

export function StuckPicker({ value, onChange }: StuckPickerProps) {
  return (
    <fieldset>
      <legend className="text-sm">When does an issue count as stuck?</legend>
      <p className="mt-0.5 font-normal text-ink-muted">
        We'll point it out once the same person has had it this long.
      </p>
      <div className="mt-3 grid grid-cols-4 gap-2">
        {choices.map(({ label, days }) => (
          <label
            key={label}
            className="relative grid h-11 cursor-pointer place-items-center rounded-[9px] border border-line-strong bg-popup text-sm text-ink-soft has-checked:text-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
          >
            <input
              type="radio"
              name="stuck-after"
              checked={value === days}
              onChange={() => onChange(days)}
              className="sr-only"
            />
            {value === days && (
              <motion.span
                layoutId="stuck-choice"
                className="absolute -inset-px rounded-[9px] border border-accent bg-accent/12"
              />
            )}
            <span className="relative">{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
