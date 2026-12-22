import { type CreateWebhookInput, webhookTopics } from '@tracker/contract'
import { type FormEvent, type RefObject, useState } from 'react'
import { Button } from '../../../../shared/ui/button.tsx'
import { Icon } from '../../../../shared/ui/icon.tsx'
import { topicNames } from './topic-names.ts'

type WebhookFormProps = {
  start: CreateWebhookInput
  action: string
  isSaving: boolean
  error: Error | null
  addressField?: RefObject<HTMLInputElement | null>
  onSave: (input: CreateWebhookInput) => void
}

export function WebhookForm(props: WebhookFormProps) {
  const { start, action, isSaving, error, addressField, onSave } = props
  const [url, setUrl] = useState(start.url)
  const [topics, setTopics] = useState(start.topics)
  const hasChanged = url.trim() !== start.url || topics.join() !== start.topics.join()
  const isReady = hasChanged && Boolean(url.trim()) && topics.length > 0 && !isSaving

  function submit(event: FormEvent) {
    event.preventDefault()
    if (isReady) onSave({ url: url.trim(), topics })
  }

  return (
    <form onSubmit={submit}>
      <input
        ref={addressField}
        type="url"
        aria-label="Address"
        placeholder="https://example.com/ply"
        value={url}
        maxLength={2000}
        onChange={(event) => setUrl(event.target.value)}
        className="w-full bg-transparent text-xl leading-8 font-semibold outline-none placeholder:font-normal placeholder:text-ink-muted"
      />
      <p className="mt-1 text-[15px] leading-6 font-normal text-ink-soft">
        Ply sends a message to this address each time something you choose happens.
      </p>
      <fieldset className="mt-4">
        <legend className="sr-only">What to hear about</legend>
        {webhookTopics.map((topic) => (
          <label key={topic} className="flex min-h-9 cursor-pointer items-center gap-3 py-1">
            <input
              type="checkbox"
              checked={topics.includes(topic)}
              onChange={({ target }) =>
                setTopics(
                  webhookTopics.filter((each) =>
                    each === topic ? target.checked : topics.includes(each),
                  ),
                )
              }
              className="peer sr-only"
            />
            <span className="grid size-4 shrink-0 place-items-center rounded-[5px] border border-ink-muted text-panel peer-checked:border-ink peer-checked:bg-ink peer-focus-visible:outline-2 peer-focus-visible:outline-accent">
              {topics.includes(topic) && <Icon name="check" className="size-3.5!" />}
            </span>
            <span className="w-20 shrink-0">{topicNames[topic].name}</span>
            <span className="min-w-0 font-normal text-ink-muted">{topicNames[topic].about}</span>
          </label>
        ))}
      </fieldset>
      {error && (
        <p role="alert" className="mt-3 text-danger">
          {error.message}
        </p>
      )}
      {(hasChanged || !start.url) && (
        <div className="mt-4 flex justify-end">
          <Button type="submit" look="main" disabled={!isReady}>
            {action}
          </Button>
        </div>
      )}
    </form>
  )
}
