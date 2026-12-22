import { useSuspenseQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { AnimatePresence, motion } from 'motion/react'
import { useRef, useState } from 'react'
import { formatDay } from '../../../shared/date/days.ts'
import { Button } from '../../../shared/ui/button.tsx'
import { Icon } from '../../../shared/ui/icon.tsx'
import { DialogWindow } from '../../../shared/window/dialog-window.tsx'
import { AddKey } from './add-key.tsx'
import { keysQuery, useKeyChanges } from './key-queries.ts'

export function KeyList({ organizationId }: { organizationId: string }) {
  const { data: keys } = useSuspenseQuery(keysQuery(organizationId))
  const { remove } = useKeyChanges(organizationId)
  const [removedId, setRemovedId] = useState<string>()
  const [isOpen, setIsOpen] = useState(false)
  const nameField = useRef<HTMLInputElement>(null)
  const close = () => setIsOpen(false)

  return (
    <section className="mt-12">
      <h2 className="text-base leading-6 font-semibold">API keys</h2>
      <p className="mt-0.5 mb-3 text-[15px] leading-6 font-normal text-ink-soft">
        Let your own scripts and tools use Ply. They work as you, in this workspace only.
      </p>
      {remove.error && (
        <p role="alert" className="mb-2 text-danger">
          {remove.error.message}
        </p>
      )}
      <AnimatePresence initial={false}>
        {keys.map(({ id, name, lastUsedAt }) => (
          <motion.div
            key={id}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="flex min-h-14 items-center gap-3.5">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-chip text-ink-soft">
                <Icon name="key" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm">{name}</span>
                <span className="block truncate font-normal text-ink-muted">
                  {lastUsedAt ? `Last used ${formatDay(new Date(lastUsedAt))}` : 'Not used yet'}
                </span>
              </span>
              {removedId === id ? (
                <>
                  <Button look="bare" onClick={() => setRemovedId(undefined)}>
                    Keep it
                  </Button>
                  <Button
                    className="text-danger!"
                    disabled={remove.isPending}
                    onClick={() => remove.mutate(id)}
                  >
                    Remove key
                  </Button>
                </>
              ) : (
                <Button look="bare" aria-label={`Remove ${name}`} onClick={() => setRemovedId(id)}>
                  Remove
                </Button>
              )}
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
      <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-2">
        <Button onClick={() => setIsOpen(true)}>Create a key</Button>
        <Link
          to="/docs/$page"
          params={{ page: 'api' }}
          className="font-normal text-ink-soft underline-offset-4 hover:text-ink hover:underline"
        >
          How to use the API
        </Link>
      </div>
      <DialogWindow title="New API key" isOpen={isOpen} onClose={close} firstField={nameField}>
        <AddKey nameField={nameField} organizationId={organizationId} onClose={close} />
      </DialogWindow>
    </section>
  )
}
