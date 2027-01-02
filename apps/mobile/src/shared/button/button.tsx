import { Words } from '../text/words.tsx'
import { Press } from './press.tsx'

const looks = {
  main: { box: 'bg-accent', words: 'text-accent-ink' },
  quiet: { box: 'bg-selected', words: 'text-ink' },
  raised: { box: 'bg-press', words: 'text-ink' },
}

type ButtonProps = {
  look: keyof typeof looks
  onPress: () => void
  isDisabled?: boolean
  className?: string
  children: string
}

export function Button({ look, onPress, isDisabled, className = '', children }: ButtonProps) {
  const { box, words } = looks[look]
  return (
    <Press
      label={children}
      disabled={isDisabled}
      onPress={onPress}
      className={`min-h-12.5 items-center justify-center rounded-2xl px-4 disabled:opacity-40 ${box} ${className}`}
    >
      <Words numberOfLines={1} className={`text-[17px] leading-[22px] font-semibold ${words}`}>
        {children}
      </Words>
    </Press>
  )
}
