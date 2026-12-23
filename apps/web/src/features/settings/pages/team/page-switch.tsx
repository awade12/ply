import { Switch } from '@base-ui/react/switch'
import { motion, useReducedMotion } from 'motion/react'
import { quick } from '../../../../shared/motion/transitions.ts'

type PageSwitchProps = { label: string; isOn: boolean; onChange: (isOn: boolean) => void }

export function PageSwitch({ label, isOn, onChange }: PageSwitchProps) {
  const isStill = useReducedMotion()
  return (
    <Switch.Root
      aria-label={label}
      checked={isOn}
      onCheckedChange={(checked) => onChange(checked)}
      className={`mt-1.5 flex h-5 w-8.5 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors ${isOn ? 'justify-end bg-ink' : 'justify-start bg-line-strong'}`}
    >
      <motion.span
        layout
        transition={isStill ? { duration: 0 } : quick}
        className={`size-4 rounded-full ${isOn ? 'bg-panel' : 'bg-ink-muted'}`}
      />
    </Switch.Root>
  )
}
