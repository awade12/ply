import { Button } from '../../../shared/ui/button.tsx'
import { Icon } from '../../../shared/ui/icon.tsx'
import { useCopy } from './use-copy.ts'

const names = { ready: 'Copy', copied: 'Copied', failed: 'Select it to copy' }

export function CodeBlock({ text }: { text: string }) {
  const { status, copy } = useCopy()
  return (
    <div className="group mt-5 flex items-start rounded-2xl bg-popup">
      <pre className="min-w-0 flex-1 overflow-x-auto px-5 py-4.5 font-mono text-[13px] leading-6 font-normal text-ink">
        <code>{text}</code>
      </pre>
      <Button
        look="bare"
        aria-label={names[status]}
        title={names[status]}
        onClick={() => copy(text)}
        className="m-3 ml-0 size-8 shrink-0 px-0 transition-opacity focus-visible:opacity-100 pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100"
      >
        <Icon name={status === 'copied' ? 'check' : 'copy'} />
      </Button>
    </div>
  )
}
