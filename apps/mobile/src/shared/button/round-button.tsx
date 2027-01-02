import type { IconName } from '@tracker/client'
import { Icon } from '../mark/icon.tsx'
import { Press } from './press.tsx'

type RoundButtonProps = {
  icon: IconName
  label: string
  isMain?: boolean
  isDisabled?: boolean
  onPress: () => void
}

export function RoundButton({ icon, label, isMain, isDisabled, onPress }: RoundButtonProps) {
  return (
    <Press
      label={label}
      hitSlop={6}
      disabled={isDisabled}
      onPress={onPress}
      className={`size-11 items-center justify-center rounded-full disabled:opacity-40 ${isMain ? 'bg-accent' : 'bg-float'}`}
    >
      <Icon name={icon} className={`size-5.5 ${isMain ? 'text-accent-ink' : 'text-ink'}`} />
    </Press>
  )
}
