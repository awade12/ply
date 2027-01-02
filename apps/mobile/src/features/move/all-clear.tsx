import { describeCount, describeRest } from '@tracker/client'
import { useEffect } from 'react'
import { View } from 'react-native'
import Animated, {
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
} from 'react-native-reanimated'
import { leftHalf, rightHalf } from '../../shared/mark/ply-mark.tsx'
import { Drawing, Shape } from '../../shared/mark/svg.ts'
import { Title, Words } from '../../shared/text/words.tsx'

const travel = 34
const settle = { duration: 700, dampingRatio: 0.75 }

type HalfProps = { path: string; tone: string; turn: SharedValue<number>; distance: number }

function Half({ path, tone, turn, distance }: HalfProps) {
  const move = useAnimatedStyle(() => ({
    transform: [{ translateY: turn.value * distance }],
  }))
  return (
    <Animated.View style={move} className="absolute inset-0">
      <Drawing viewBox="11 7 42 50" className="size-full">
        <Shape d={path} className={tone} />
      </Drawing>
    </Animated.View>
  )
}

export function AllClear() {
  const turn = useSharedValue(0)

  useEffect(() => {
    turn.value = withDelay(250, withSpring(1, settle))
  }, [turn])

  return (
    <View className="px-6 pt-16">
      <View className="h-42.25 w-35.5">
        <Half path={leftHalf} tone="fill-ink" turn={turn} distance={travel} />
        <Half path={rightHalf} tone="fill-accent" turn={turn} distance={-travel} />
      </View>
      <Title
        adjustsFontSizeToFit
        numberOfLines={1}
        className="pt-10 text-[44px] leading-12 tracking-[-1.3px]"
      >
        {describeCount(0)}
      </Title>
      <Words className="pt-2.5 text-[17px] leading-[26px] text-ink-soft">{describeRest(0)}</Words>
    </View>
  )
}
