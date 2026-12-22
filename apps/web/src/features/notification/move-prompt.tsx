import { useQuery } from '@tanstack/react-query'
import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'
import { Button } from '../../shared/ui/button.tsx'
import { notificationsQuery, useNotifications } from './notification-queries.ts'

const answerKey = 'notification-answer'

export function MovePrompt() {
  const { data } = useQuery(notificationsQuery)
  const { turnOn } = useNotifications()
  const [hasAnswer, setHasAnswer] = useState(() => localStorage.getItem(answerKey) !== null)
  const isShown = data?.canPush && !data.isBlocked && !data.isOn && !hasAnswer

  function dismiss() {
    localStorage.setItem(answerKey, 'no')
    setHasAnswer(true)
  }

  return (
    <AnimatePresence>
      {isShown && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="mt-6 flex flex-wrap items-center gap-x-1 gap-y-2 font-normal text-ink-soft"
        >
          <p className="mr-3" role={turnOn.error ? 'alert' : undefined}>
            {turnOn.error?.message ?? 'Hear about your next move when Ply is closed?'}
          </p>
          <Button disabled={turnOn.isPending} onClick={() => turnOn.mutate(data.publicKey)}>
            Turn on notifications
          </Button>
          <Button look="bare" onClick={dismiss}>
            Not now
          </Button>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
