import * as Haptics from 'expo-haptics'
import type { ReactNode } from 'react'
import Swipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable'
import Animated, {
  Extrapolation,
  interpolate,
  type SharedValue,
  useAnimatedStyle,
} from 'react-native-reanimated'
import { Press } from '../../shared/button/press.tsx'
import { Icon } from '../../shared/mark/icon.tsx'
import { Words } from '../../shared/text/words.tsx'

type SwipeToPassProps = { onPass: () => void; children: ReactNode }

export function SwipeToPass({ onPass, children }: SwipeToPassProps) {
  return (
    <Swipeable
      friction={1.4}
      rightThreshold={50}
      overshootFriction={6}
      dragOffsetFromRight={-16}
      onSwipeableWillOpen={() => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)}
      renderRightActions={(progress, _, row) => (
        <PassBlock progress={progress} row={row} onPass={onPass} />
      )}
    >
      {children}
    </Swipeable>
  )
}

type PassBlockProps = {
  progress: SharedValue<number>
  row: SwipeableMethods
  onPass: () => void
}

function PassBlock({ progress, row, onPass }: PassBlockProps) {
  const appear = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0.2, 0.8], [0, 1], Extrapolation.CLAMP),
    transform: [{ scale: interpolate(progress.value, [0, 1], [0.8, 1], Extrapolation.CLAMP) }],
  }))
  return (
    <Animated.View style={appear} className="w-31 justify-center">
      <Press
        label="Pass"
        onPress={() => {
          row.close()
          onPass()
        }}
        className="h-14 w-25 flex-row items-center justify-center gap-1.5 rounded-[18px] bg-accent"
      >
        <Words className="text-base leading-5.5 font-semibold text-accent-ink">Pass</Words>
        <Icon name="arrow" weight={1.5} className="size-5.5 text-accent-ink" />
      </Press>
    </Animated.View>
  )
}
