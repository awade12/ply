import { Button } from '../../../../shared/ui/button.tsx'
import { Icon } from '../../../../shared/ui/icon.tsx'

export function HideButton({ title, onHide }: { title: string; onHide: () => void }) {
  return (
    <Button
      look="bare"
      size="icon"
      aria-label={`Take “${title}” off the roadmap`}
      title="Take off the roadmap"
      onClick={onHide}
      className="absolute! top-1.5 right-2 opacity-0 transition-opacity group-hover/item:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"
    >
      <Icon name="hide" />
    </Button>
  )
}
