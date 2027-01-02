import type { ReactNode } from 'react'
import { Press } from '../button/press.tsx'
import { Words } from '../text/words.tsx'

type FactProps = {
  name: string
  text: string
  tone?: string
  onPress: () => void
  children: ReactNode
}

export function Fact({ name, text, tone = 'text-ink-soft', onPress, children }: FactProps) {
  return (
    <Press
      label={`${name}: ${text}`}
      hitSlop={6}
      onPress={onPress}
      className="min-h-9 flex-row items-center gap-1.5"
    >
      {children}
      <Words className={`text-[15px] leading-5 ${tone}`}>{text}</Words>
    </Press>
  )
}
