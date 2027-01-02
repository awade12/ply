// Keeps what it holds on top of the keyboard, moving with the same curve as the keyboard of an iPhone.
import type { ReactNode } from 'react'
import { useKeyboardHandler } from 'react-native-keyboard-controller'
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

const keyboardCurve = { mass: 3, stiffness: 1000, damping: 500, overshootClamping: true }

export function AboveKeyboard({ children }: { children: ReactNode }) {
  const { bottom } = useSafeAreaInsets()
  const lift = useSharedValue(0)
  useKeyboardHandler(
    {
      onStart: ({ height }) => {
        'worklet'
        lift.value = withSpring(Math.min(bottom - height, 0), keyboardCurve)
      },
      onInteractive: ({ height }) => {
        'worklet'
        lift.value = Math.min(bottom - height, 0)
      },
    },
    [bottom],
  )
  const place = useAnimatedStyle(() => ({ transform: [{ translateY: lift.value }] }))
  return <Animated.View style={place}>{children}</Animated.View>
}
