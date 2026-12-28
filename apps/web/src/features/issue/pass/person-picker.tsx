import { motion } from 'motion/react'
import { useId } from 'react'
import { Avatar } from '../../../shared/ui/avatar.tsx'
import { shortenName } from '../../person/describe-person.ts'
import type { Person } from '../../team/workspace-queries.ts'

type PersonPickerProps = {
  people: Person[]
  value: string | null
  onChange: (personId: string) => void
}

export function PersonPicker({ people, value, onChange }: PersonPickerProps) {
  const name = useId()
  return (
    <div className="flex max-h-40 flex-wrap gap-2 overflow-y-auto p-0.5">
      {people.map((person) => (
        <label
          key={person.id}
          className="relative flex h-8.5 max-w-full cursor-pointer items-center gap-2 rounded-full bg-chip px-3 text-ink-soft has-checked:text-ink has-focus-visible:outline-2 has-focus-visible:outline-accent"
        >
          <input
            type="radio"
            name={name}
            checked={value === person.id}
            onChange={() => onChange(person.id)}
            className="sr-only"
          />
          {value === person.id && (
            <motion.span
              layoutId={name}
              className="absolute inset-0 rounded-full border border-accent bg-accent/12"
            />
          )}
          <Avatar person={person} />
          <span className="relative truncate">{shortenName(person)}</span>
        </label>
      ))}
    </div>
  )
}
