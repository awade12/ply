import { type ProjectColor, projectColors } from '@tracker/contract'
import { motion } from 'motion/react'
import { type ReactNode, useId } from 'react'

type ColorPickerProps = {
  value: ProjectColor
  onChange: (color: ProjectColor) => void
  renderMark: (color: ProjectColor) => ReactNode
}

export function ColorPicker({ value, onChange, renderMark }: ColorPickerProps) {
  const name = useId()
  return (
    <fieldset aria-label="Color" className="flex gap-1">
      {projectColors.map((color) => (
        <label
          key={color}
          title={color}
          className="relative grid size-7 cursor-pointer place-items-center rounded-full has-focus-visible:outline-2 has-focus-visible:outline-accent"
        >
          <input
            type="radio"
            name={name}
            aria-label={color}
            checked={value === color}
            onChange={() => onChange(color)}
            className="sr-only"
          />
          {value === color && (
            <motion.span
              layoutId={name}
              className="absolute inset-0 rounded-full border border-ink-muted"
            />
          )}
          {renderMark(color)}
        </label>
      ))}
    </fieldset>
  )
}
