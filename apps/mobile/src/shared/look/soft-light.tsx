// Shapes blurred until only their colors are left, behind the top of a page. They go out as the page scrolls up.
import type { ReactNode } from 'react'
import { View } from 'react-native'
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated'
import { Defs, FeGaussianBlur, Filter, G } from 'react-native-svg'
import { Drawing } from '../mark/svg.ts'

type SoftLightProps = {
  viewBox: string
  blur: number
  scrolled: SharedValue<number>
  children: ReactNode
}

export function SoftLight({ viewBox, blur, scrolled, children }: SoftLightProps) {
  const glow = useAnimatedStyle(() => ({ opacity: 1 - scrolled.value }))
  return (
    <Animated.View
      pointerEvents="none"
      style={glow}
      className="absolute inset-x-0 top-0 h-80 overflow-hidden"
    >
      <Drawing
        viewBox={viewBox}
        preserveAspectRatio="xMidYMid slice"
        className="absolute -inset-20 opacity-45"
      >
        <Defs>
          <Filter id="soft" x="-50%" y="-50%" width="200%" height="200%">
            <FeGaussianBlur stdDeviation={blur} />
          </Filter>
        </Defs>
        <G filter="url(#soft)">{children}</G>
      </Drawing>
      <View className="absolute inset-x-0 bottom-0 h-72 fade-to-bottom" />
    </Animated.View>
  )
}
