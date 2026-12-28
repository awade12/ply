import { Popover } from '@base-ui/react/popover'
import type { PassIssueInput } from '@tracker/contract'
import { type FormEvent, type ReactElement, useState } from 'react'
import { Button } from '../../../shared/ui/button.tsx'
import { shortenName } from '../../person/describe-person.ts'
import type { Person } from '../../team/workspace-queries.ts'
import { PersonPicker } from './person-picker.tsx'

type PassFormProps = { people: Person[]; onPass: (pass: PassIssueInput) => void }
type PassPopoverProps = PassFormProps & { trigger?: ReactElement }

const usualTrigger = <Button>Pass to…</Button>

export function PassPopover({ people, onPass, trigger = usualTrigger }: PassPopoverProps) {
  const [isOpen, setIsOpen] = useState(false)
  return (
    <Popover.Root open={isOpen} onOpenChange={(open) => setIsOpen(open)}>
      <Popover.Trigger render={trigger} />
      <Popover.Portal>
        <Popover.Positioner sideOffset={6} align="start" collisionPadding={12} className="z-30">
          <Popover.Popup className="w-80 max-w-[calc(100vw-24px)] origin-[var(--transform-origin)] rounded-xl border border-line-strong bg-popup p-4 shadow-2xl shadow-black/60 outline-none transition-[scale,opacity] duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
            <Popover.Title className="text-sm">Who's next?</Popover.Title>
            {people.length > 0 ? (
              <PassForm
                people={people}
                onPass={(pass) => {
                  setIsOpen(false)
                  onPass(pass)
                }}
              />
            ) : (
              <Popover.Description className="mt-1 font-normal text-ink-soft">
                You're the only person here so far.
              </Popover.Description>
            )}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}

function PassForm({ people, onPass }: PassFormProps) {
  const [holderId, setHolderId] = useState(people[0]?.id ?? null)
  const [nextStep, setNextStep] = useState('')
  const holder = people.find(({ id }) => id === holderId)

  function submit(event: FormEvent) {
    event.preventDefault()
    onPass({ holderId, nextStep })
  }

  return (
    <form onSubmit={submit} className="mt-3 flex flex-col gap-3">
      <PersonPicker people={people} value={holderId} onChange={setHolderId} />
      <textarea
        aria-label="What do they need to do?"
        placeholder="What do they need to do?"
        value={nextStep}
        onChange={(event) => setNextStep(event.target.value)}
        maxLength={500}
        rows={3}
        className="w-full resize-none rounded-[9px] border border-line-strong bg-raised p-3 text-sm font-normal outline-none transition-colors placeholder:text-ink-muted focus:border-accent"
      />
      <Button type="submit" look="main">
        <span className="truncate">Pass to {holder && shortenName(holder)}</span>
      </Button>
    </form>
  )
}
