import { useState } from 'react'
import { CopyText } from '../../../../shared/text/copy-text.tsx'
import { Button } from '../../../../shared/ui/button.tsx'
import { useWebhookChanges, type Webhook } from '../webhook-queries.ts'
import { DeliveryList } from './delivery-list.tsx'
import { WebhookForm } from './webhook-form.tsx'

type WebhookDetailsProps = { organizationId: string; webhook: Webhook; onClose: () => void }

export function WebhookDetails({ organizationId, webhook, onClose }: WebhookDetailsProps) {
  const { id, url, topics, isOn, stoppedAt, deliveries } = webhook
  const { change, remove, test, showSecret } = useWebhookChanges(organizationId, id)
  const [isRemoving, setIsRemoving] = useState(false)
  const error = remove.error ?? test.error ?? showSecret.error

  return (
    <div className="px-6 pt-2 pb-5">
      {stoppedAt && (
        <p className="mb-4 leading-5 font-normal text-danger">
          Ply turned this off because nothing arrived anymore. Fix the address, then turn it on.
        </p>
      )}
      <WebhookForm
        key={`${url} ${topics.join()}`}
        start={{ url, topics }}
        action="Save"
        isSaving={change.isPending}
        error={change.error}
        onSave={(input) => change.mutate(input)}
      />

      <div className="mt-6 flex flex-col gap-6">
        {showSecret.data ? (
          <CopyText
            label="Secret"
            hint="Your tool uses it to check that a message is from Ply"
            text={showSecret.data.secret}
          />
        ) : (
          <div className="flex items-end gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-sm leading-6">Secret</p>
              <p className="font-normal text-ink-muted">
                Your tool uses it to check that a message is from Ply
              </p>
            </div>
            <Button disabled={showSecret.isPending} onClick={() => showSecret.mutate()}>
              Show
            </Button>
          </div>
        )}
        <div className="flex items-end gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm leading-6">Try it</p>
            <p
              role="status"
              className={`font-normal ${test.data?.problem ? 'text-danger' : 'text-ink-muted'}`}
            >
              {test.data
                ? (test.data.problem ?? 'It arrived')
                : 'Send a message without any work in it'}
            </p>
          </div>
          <Button disabled={test.isPending} onClick={() => test.mutate()}>
            {test.isPending ? 'Sending' : 'Send a test'}
          </Button>
        </div>
        <section>
          <h3 className="mb-1 text-sm leading-6">Last messages</h3>
          <DeliveryList deliveries={deliveries} />
        </section>
      </div>

      {error && (
        <p role="alert" className="mt-4 text-danger">
          {error.message}
        </p>
      )}
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        {isRemoving ? (
          <>
            <Button look="bare" onClick={() => setIsRemoving(false)}>
              Keep it
            </Button>
            <Button
              className="text-danger!"
              disabled={remove.isPending}
              onClick={() => remove.mutate(undefined, { onSuccess: onClose })}
            >
              Remove webhook
            </Button>
          </>
        ) : (
          <>
            <Button look="bare" onClick={() => setIsRemoving(true)}>
              Remove
            </Button>
            <Button disabled={change.isPending} onClick={() => change.mutate({ isOn: !isOn })}>
              {isOn ? 'Turn off' : 'Turn on'}
            </Button>
          </>
        )}
      </div>
    </div>
  )
}
