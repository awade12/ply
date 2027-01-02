// Waits a moment before it says anything, so a short gap in the connection goes by unnoticed.
import { onlineManager, useMutationState } from '@tanstack/react-query'
import { useSyncExternalStore } from 'react'
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated'
import { describeWaiting, isWaiting } from '../../shared/data/offline/send-later.ts'
import { Words } from '../../shared/text/words.tsx'

const patience = 1500

export function OfflineLine() {
  const isOnline = useSyncExternalStore(
    (listener) => onlineManager.subscribe(listener),
    () => onlineManager.isOnline(),
  )
  const { length } = useMutationState({ filters: isWaiting, select: () => true })
  if (isOnline) return null
  return (
    <Animated.View entering={FadeIn.delay(patience)} exiting={FadeOut} className="px-6 pb-3">
      <Words
        accessibilityLiveRegion="polite"
        className="text-center text-[15px] leading-5 text-ink-soft"
      >
        {length > 0
          ? `Can't reach your Ply. ${describeWaiting(length)} will be sent later.`
          : "Can't reach your Ply."}
      </Words>
    </Animated.View>
  )
}
