// A note shows its own cover, or the colors of its icon.
import { type PageLook, pageLights } from '@tracker/client'
import { View } from 'react-native'
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated'
import { SoftLight } from '../../../shared/look/soft-light.tsx'
import { Dot, Shape } from '../../../shared/mark/svg.ts'
import { Picture } from '../../../shared/picture/picture.tsx'

type NoteLightProps = { note: PageLook; scrolled: SharedValue<number> }

export function NoteLight({ note, scrolled }: NoteLightProps) {
  const { icon, hasCover, coverImageId } = note
  const glow = useAnimatedStyle(() => ({ opacity: 1 - scrolled.value }))
  if (!hasCover) return null
  if (coverImageId) {
    return (
      <Animated.View pointerEvents="none" style={glow} className="absolute inset-x-0 top-0 h-80">
        <Picture
          path={`/api/images/${coverImageId}`}
          label="Cover"
          className="h-full w-full opacity-60"
        />
        <View className="absolute inset-x-0 bottom-0 h-72 fade-to-bottom" />
      </Animated.View>
    )
  }
  if (!icon) return null
  const [back, right, left] = pageLights[icon]
  return (
    <SoftLight viewBox="0 0 142 106" blur={30} scrolled={scrolled}>
      <Shape d="M-60 -60H200V170H-60Z" className={back} />
      <Dot cx={113} cy={43} r={42} className={right} />
      <Dot cx={23} cy={58} r={45} className={left} />
    </SoftLight>
  )
}
