// Blurs what scrolls under the edge of a page, more the closer it gets, and melts it into the background.
// The blur itself is animated, because iOS drops it when anything around it is see-through.
// The masked view's own types are older than React Native's, so its props are written out here.
import MaskedView from '@react-native-masked-view/masked-view'
import { BlurView } from 'expo-blur'
import type { ComponentType, ReactElement } from 'react'
import { View, type ViewProps } from 'react-native'
import Animated, {
  type SharedValue,
  useAnimatedProps,
  useAnimatedStyle,
} from 'react-native-reanimated'

const AnimatedBlur = Animated.createAnimatedComponent(BlurView)
const Masked = MaskedView as unknown as ComponentType<ViewProps & { maskElement: ReactElement }>
const strength = 24
const fill = { flex: 1 }

const looks = {
  canvas: { solid: 'bg-canvas', top: 'melt-up-canvas', bottom: 'melt-down-canvas' },
  raised: { solid: 'bg-raised', top: 'melt-up-raised', bottom: 'melt-down-raised' },
}

type ScrollEdgeProps = {
  at: 'top' | 'bottom'
  solid?: number
  soft?: number
  on?: keyof typeof looks
  shown?: SharedValue<number>
}

export function ScrollEdge({ at, solid = 0, soft = 44, on = 'canvas', shown }: ScrollEdgeProps) {
  const blur = useAnimatedProps(() => ({ intensity: strength * (shown?.value ?? 1) }))
  const melt = useAnimatedStyle(() => ({ opacity: shown?.value ?? 1 }))
  const isTop = at === 'top'
  const direction = isTop ? 'flex-col' : 'flex-col-reverse'
  return (
    <View
      pointerEvents="none"
      style={{ height: solid + soft }}
      className={`absolute inset-x-0 ${isTop ? 'top-0' : 'bottom-0'}`}
    >
      <Masked
        style={fill}
        maskElement={
          <View className={`flex-1 ${direction}`}>
            <View style={{ height: solid }} className="bg-black" />
            <View className={`flex-1 ${isTop ? 'mask-up' : 'mask-down'}`} />
          </View>
        }
      >
        <AnimatedBlur tint="dark" animatedProps={blur} style={fill} />
      </Masked>
      <Animated.View style={melt} className={`absolute inset-0 ${direction}`}>
        <View style={{ height: solid }} className={looks[on].solid} />
        <View className={`flex-1 ${looks[on][at]}`} />
      </Animated.View>
    </View>
  )
}
