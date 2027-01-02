import type { TabTriggerSlotProps } from 'expo-router/ui'
import type { ReactNode } from 'react'
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated'
import { Press } from '../../shared/button/press.tsx'
import { Words } from '../../shared/text/words.tsx'

type BarPlaceProps = Omit<TabTriggerSlotProps, 'className' | 'children' | 'ref'> & {
  label: string
  hint?: string
  renderMark: (isOpen: boolean) => ReactNode
}

export function BarPlace({ label, hint, renderMark, isFocused, ...props }: BarPlaceProps) {
  const isOpen = Boolean(isFocused)
  return (
    <Animated.View layout={LinearTransition.duration(220)}>
      <Press
        {...props}
        label={label}
        accessibilityHint={hint}
        accessibilityRole="tab"
        accessibilityState={{ selected: isOpen }}
        className="h-15 flex-row items-center gap-2 px-3"
      >
        {renderMark(isOpen)}
        {isOpen && (
          <Animated.View entering={FadeIn.delay(80).duration(160)}>
            <Words
              maxFontSizeMultiplier={1.2}
              className="text-base leading-5.5 font-semibold tracking-[-0.2px] text-ink"
            >
              {label}
            </Words>
          </Animated.View>
        )}
      </Press>
    </Animated.View>
  )
}
