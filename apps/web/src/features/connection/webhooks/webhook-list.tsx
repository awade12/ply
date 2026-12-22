import { useSuspenseQuery } from '@tanstack/react-query'
import type { WebhookTopic } from '@tracker/contract'
import { AnimatePresence, motion } from 'motion/react'
import { useRef, useState } from 'react'
import { Button } from '../../../shared/ui/button.tsx'
import { Icon } from '../../../shared/ui/icon.tsx'
import { DialogWindow } from '../../../shared/window/dialog-window.tsx'
import { useCreateWebhook, type Webhook, webhooksQuery } from './webhook-queries.ts'
import { topicNames } from './window/topic-names.ts'
import { WebhookDetails } from './window/webhook-details.tsx'
import { WebhookForm } from './window/webhook-form.tsx'

const firstTopics: WebhookTopic[] = ['moves']

function describeWebhook({ isOn, stoppedAt, topics, deliveries }: Webhook) {
  if (stoppedAt) return 'Stopped, because nothing arrived anymore'
  if (!isOn) return 'Turned off'
  const [latest] = deliveries
  if (latest?.problem && !latest.deliveredAt) return `Last message: ${latest.problem}`
  return topics.map((topic) => topicNames[topic].name).join(', ')
}

export function WebhookList({ organizationId }: { organizationId: string }) {
  const { data: webhooks } = useSuspenseQuery(webhooksQuery(organizationId))
  const create = useCreateWebhook(organizationId)
  const [openId, setOpenId] = useState<string>()
  const [isAdding, setIsAdding] = useState(false)
  const addressField = useRef<HTMLInputElement>(null)
  const opened = webhooks.find(({ id }) => id === openId)

  function startAdding() {
    create.reset()
    setOpenId(undefined)
    setIsAdding(true)
  }

  function close() {
    setIsAdding(false)
    setOpenId(undefined)
  }

  return (
    <section className="mt-12">
      <h2 className="text-base leading-6 font-semibold">Webhooks</h2>
      <p className="mt-0.5 mb-3 text-[15px] leading-6 font-normal text-ink-soft">
        Tell your other tools the moment something changes, like when it becomes someone’s move.
      </p>
      <AnimatePresence initial={false}>
        {webhooks.map((webhook) => (
          <motion.div
            key={webhook.id}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="flex min-h-14 items-center gap-3.5">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-chip text-ink-soft">
                <Icon name="link" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm">
                  {webhook.url.replace(/^https?:\/\//, '')}
                </span>
                <span
                  className={`block truncate font-normal ${webhook.stoppedAt ? 'text-danger' : 'text-ink-muted'}`}
                >
                  {describeWebhook(webhook)}
                </span>
              </span>
              <Button
                look="bare"
                aria-label={`Open ${webhook.url}`}
                onClick={() => setOpenId(webhook.id)}
              >
                Open
              </Button>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
      <Button className="mt-2" onClick={startAdding}>
        Add a webhook
      </Button>
      <DialogWindow
        title={opened ? 'Webhook' : 'New webhook'}
        isOpen={isAdding || Boolean(opened)}
        onClose={close}
        firstField={isAdding ? addressField : undefined}
      >
        {opened ? (
          <WebhookDetails organizationId={organizationId} webhook={opened} onClose={close} />
        ) : (
          <div className="px-6 pt-2 pb-5">
            <WebhookForm
              start={{ url: '', topics: firstTopics }}
              action="Add webhook"
              isSaving={create.isPending}
              error={create.error}
              addressField={addressField}
              onSave={(input) =>
                create.mutate(input, {
                  onSuccess: ({ id }) => {
                    setIsAdding(false)
                    setOpenId(id)
                  },
                })
              }
            />
          </div>
        )}
      </DialogWindow>
    </section>
  )
}
