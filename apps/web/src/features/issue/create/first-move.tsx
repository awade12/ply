import { motion } from 'motion/react'
import { Avatar } from '../../../shared/ui/avatar.tsx'
import { shortenName } from '../../person/describe-person.ts'
import type { Person } from '../../team/workspace-queries.ts'

type FirstMoveProps = {
  people: Person[]
  userId: string
  value: string | null
  onChange: (holderId: string | null) => void
}

export function FirstMove({ people, userId, value, onChange }: FirstMoveProps) {
  const choices = [
    ...people.map((person) => ({
      id: person.id as string | null,
      label: person.id === userId ? 'You' : shortenName(person),
      person,
    })),
    { id: null, label: 'Decide later', person: undefined },
  ]
  return (
    <fieldset className="min-w-0 border-t border-line-strong px-6 pt-4 pb-5">
      <legend className="float-left mb-3 w-full">Who has the first move?</legend>
      <div className="clear-both flex flex-wrap gap-2">
        {choices.map(({ id, label, person }) => (
          <label
            key={id ?? 'later'}
            className="relative flex h-8.5 max-w-full cursor-pointer items-center gap-2 rounded-full bg-chip px-3 text-ink-soft has-checked:text-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
          >
            <input
              type="radio"
              name="first-move"
              checked={value === id}
              onChange={() => onChange(id)}
              className="sr-only"
            />
            {value === id && (
              <motion.span
                layoutId="first-move"
                className="absolute inset-0 rounded-full border border-accent bg-accent/12"
              />
            )}
            {person && <Avatar person={person} />}
            <span className="relative truncate">{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
