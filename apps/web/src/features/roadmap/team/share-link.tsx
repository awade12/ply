import { maxRoadmapName } from '@tracker/contract'
import { useState } from 'react'
import { EditableText } from '../../../shared/text/editable-text.tsx'
import { Button } from '../../../shared/ui/button.tsx'

type ShareLinkProps = { name: string; canRename: boolean; onRename: (name: string) => void }

const writeName = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

export function ShareLink({ name, canRename, onRename }: ShareLinkProps) {
  const [copied, setCopied] = useState<string>()
  const { host, origin } = window.location
  const address = `${origin}/roadmap/${name}`

  async function copy() {
    await navigator.clipboard.writeText(address).then(
      () => setCopied(address),
      () => setCopied(undefined),
    )
  }

  function rename(text: string) {
    const next = writeName(text)
    if (next && next !== name) onRename(next)
  }

  return (
    <div>
      <p className="font-normal text-ink-muted">
        {canRename ? 'Link to share. Click the end to change it' : 'Link to share'}
      </p>
      <p className="mt-1 leading-5 font-normal wrap-anywhere text-ink-soft">{host}/roadmap/</p>
      <div className="flex items-center gap-2">
        {canRename ? (
          <EditableText
            label="Name in the link"
            value={name}
            maxLength={maxRoadmapName}
            isRequired
            onSave={rename}
            className="min-w-0 flex-1 text-sm leading-6 text-ink"
          />
        ) : (
          <p className="min-w-0 flex-1 py-1 text-sm leading-6 wrap-anywhere">{name}</p>
        )}
        <a
          href={address}
          target="_blank"
          rel="noreferrer"
          className="rounded-[7px] px-3 py-1.5 text-ink-soft transition-colors hover:bg-selected hover:text-ink"
        >
          Open
        </a>
        <Button onClick={copy}>{copied === address ? 'Copied' : 'Copy'}</Button>
      </div>
    </div>
  )
}
