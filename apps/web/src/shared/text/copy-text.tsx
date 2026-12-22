import { useState } from 'react'
import { Button } from '../ui/button.tsx'

type CopyTextProps = { label?: string; hint: string; text: string }

export function CopyText({ label, hint, text }: CopyTextProps) {
  const [status, setStatus] = useState<'ready' | 'copied' | 'failed'>('ready')

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setStatus('copied')
    } catch {
      setStatus('failed')
    }
  }

  const names = { ready: 'Copy', copied: 'Copied', failed: 'Select it to copy' }
  return (
    <div>
      {label && <p className="text-sm leading-6">{label}</p>}
      <div className="flex items-end gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-normal text-ink-muted">{hint}</p>
          <code className="mt-1 block font-mono text-xs leading-5 wrap-anywhere text-ink-soft select-all">
            {text}
          </code>
        </div>
        <Button aria-label={`${names[status]}: ${label ?? hint}`} onClick={copy}>
          {names[status]}
        </Button>
      </div>
    </div>
  )
}
