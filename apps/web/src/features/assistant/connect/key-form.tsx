import { type FormEvent, useState } from 'react'
import { Button } from '../../../shared/ui/button.tsx'
import { TextField } from '../../../shared/ui/text-field.tsx'

type KeyFormProps = { isPending: boolean; onConnect: (key: string) => void }

export function KeyForm({ isPending, onConnect }: KeyFormProps) {
  const [key, setKey] = useState('')
  const isReady = Boolean(key.trim()) && !isPending

  function submit(event: FormEvent) {
    event.preventDefault()
    if (isReady) onConnect(key)
  }

  return (
    <form onSubmit={submit} className="max-w-xl">
      <div className="flex items-end gap-2">
        <div className="min-w-0 flex-1">
          <TextField
            label="Anthropic API key"
            type="password"
            autoComplete="off"
            spellCheck={false}
            placeholder="Paste your key"
            value={key}
            onChange={(event) => setKey(event.target.value)}
          />
        </div>
        <Button type="submit" look="main" size="large" disabled={!isReady}>
          {isPending ? 'Checking' : 'Connect'}
        </Button>
      </div>
      <p className="mt-3 leading-5 font-normal text-ink-muted">
        <a
          href="https://platform.claude.com/settings/keys"
          target="_blank"
          rel="noreferrer"
          className="text-ink-soft underline-offset-4 hover:text-ink hover:underline"
        >
          Get one from Anthropic
        </a>
        . Ply locks it away on your server and never shows it again, not even to you.
      </p>
    </form>
  )
}
