import { Popover } from '@base-ui/react/popover'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { type Cycle, describeLeftovers, describeToday } from '@tracker/client'
import type { FinishCycleInput } from '@tracker/contract'
import { useState } from 'react'
import { Button } from '../../../shared/ui/button.tsx'
import { finishCycle } from '../cycles-query.ts'

export function FinishCycle({ cycle, leftoverCount }: { cycle: Cycle; leftoverCount: number }) {
  const [isOpen, setIsOpen] = useState(false)
  const queryClient = useQueryClient()
  const finish = useMutation({
    mutationFn: (leftovers: FinishCycleInput['leftovers']) =>
      finishCycle(cycle.id, { today: describeToday(), leftovers }),
    onSuccess: async () => {
      setIsOpen(false)
      await Promise.all(
        ['issues', 'issue', 'cycles'].map((key) =>
          queryClient.invalidateQueries({ queryKey: [key] }),
        ),
      )
    },
  })
  const { title, text, carry } = describeLeftovers(leftoverCount, cycle)

  return (
    <Popover.Root open={isOpen} onOpenChange={(open) => setIsOpen(open)}>
      <Popover.Trigger render={<Button />}>Finish cycle</Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner sideOffset={6} align="end" className="z-30">
          <Popover.Popup className="w-80 max-w-[calc(100vw-24px)] origin-[var(--transform-origin)] rounded-xl border border-line-strong bg-popup p-4 shadow-2xl shadow-black/60 outline-none transition-[scale,opacity] duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
            <Popover.Title className="text-sm">{title}</Popover.Title>
            <Popover.Description className="mt-1 font-normal text-ink-soft">
              {text}
            </Popover.Description>
            <div className="mt-4 flex flex-col gap-2">
              <Button
                look="main"
                disabled={finish.isPending}
                onClick={() => finish.mutate('next-cycle')}
              >
                {carry}
              </Button>
              <Button disabled={finish.isPending} onClick={() => finish.mutate('no-cycle')}>
                Just finish
              </Button>
            </div>
            {finish.error && (
              <p role="alert" className="mt-3 text-danger">
                {finish.error.message}
              </p>
            )}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}
