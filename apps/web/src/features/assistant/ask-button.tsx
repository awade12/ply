import { PlyMark } from '../../shared/brand/ply-mark.tsx'
import { Button } from '../../shared/ui/button.tsx'
import { useAsk } from './ask-context.ts'

export function AskButton() {
  const { isOpen, isWorking, toggle } = useAsk()
  return (
    <Button
      look="bare"
      aria-label="Ask Ply"
      aria-expanded={isOpen}
      title="Ask Ply (⌘J)"
      onClick={toggle}
      className={`h-7 px-1.5 ${isOpen ? 'bg-selected text-ink' : ''}`}
    >
      <PlyMark className="h-4" isSwapped={isOpen} isWorking={isWorking} />
      <span className="@max-3xl:hidden">Ask Ply</span>
      <span className="font-normal text-ink-muted @max-3xl:hidden">⌘J</span>
    </Button>
  )
}
