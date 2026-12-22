import { AnimatePresence, motion } from 'motion/react'
import { CopyText } from '../../shared/text/copy-text.tsx'
import { Button } from '../../shared/ui/button.tsx'
import { Icon } from '../../shared/ui/icon.tsx'

type ConnectAgentProps = { accessKey: string; isSeen: boolean; onClose: () => void }

export function ConnectAgent({ accessKey, isSeen, onClose }: ConnectAgentProps) {
  const address = `${window.location.origin}/api/mcp`
  const command = `claude mcp add --transport http ply ${address} --header "Authorization: Bearer ${accessKey}"`
  return (
    <div className="px-6 pt-1 pb-5">
      <p className="leading-5 font-normal text-ink-soft">
        Copy what you need now. For safety, the key is only shown this once.
      </p>
      <div className="mt-5 flex flex-col gap-5">
        <CopyText label="Claude Code" hint="Run this in a terminal" text={command} />
        <CopyText label="Any other MCP tool" hint="Address" text={address} />
        <CopyText hint="Key, sent as a Bearer token" text={accessKey} />
      </div>
      <div className="mt-6 flex items-center justify-between gap-4">
        <AnimatePresence mode="wait" initial={false}>
          <motion.p
            key={String(isSeen)}
            role="status"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className={`flex items-center gap-2 ${isSeen ? 'text-accent' : 'font-normal text-ink-muted'}`}
          >
            {isSeen && <Icon name="check" />}
            {isSeen ? 'Connected' : 'Waiting for it to connect'}
          </motion.p>
        </AnimatePresence>
        <Button look={isSeen ? 'main' : 'quiet'} onClick={onClose}>
          Done
        </Button>
      </div>
    </div>
  )
}
